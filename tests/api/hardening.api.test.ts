import { describe, it, expect, beforeEach, afterEach, afterAll, vi } from 'vitest';
import request from 'supertest';
import { app } from '../../server/src/app.js';
import { prisma } from '../../server/src/prisma.js';
import { transactionService } from '../../server/src/services/transaction.service.js';
import { summaryService } from '../../server/src/services/summary.service.js';
import { adminService } from '../../server/src/services/admin.service.js';
import { resetDatabase, createTestSession } from '../helpers/db.helper.js';
import { insertDemoLedger } from '../helpers/ledger.helper.js';

// State-changing requests must carry an Origin (NFR-10); act as the Vite dev origin.
const TEST_ORIGIN = 'http://localhost:3000';

// What an unexpected failure could carry: SQL, a table name, a file path and a stack.
const LEAKY_MESSAGE =
  'Invalid `prisma.transaction.findMany()` invocation: SELECT * FROM "transactions" WHERE user_id = $1; ' +
  'relation "allocation_lines" at C:\\app\\server\\src\\services\\summary.service.ts:42 (node_modules/@prisma/client)';
const LEAKS = ['SELECT', 'transactions', 'allocation_lines', 'prisma', 'relation', '.ts:', 'C:\\', 'node_modules', '    at ', 'Error:'];

function unexpectedFailure(): Error {
  return new Error(LEAKY_MESSAGE);
}

describe('F-18 Failure handling: NFR-04 re-run on every Sprint 3 route (TEST-18.5, A)', () => {
  let aliceToken: string;
  let adminToken: string;
  let paymentId: string;

  beforeEach(async () => {
    const { alice, admin } = await resetDatabase();
    aliceToken = await createTestSession(alice.id);
    adminToken = await createTestSession(admin.id);
    const ledger = await insertDemoLedger(alice.id);
    paymentId = ledger.cardChargeTransactionId;
    // The generic handler logs the error with its request id; keep the test output clean.
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  const cases: Array<{
    route: string;
    fail: () => void;
    send: () => request.Test;
  }> = [
    {
      route: 'GET /transactions with filters (F-14)',
      fail: () => vi.spyOn(transactionService, 'listTransactions').mockRejectedValue(unexpectedFailure()),
      send: () => request(app).get('/api/v1/transactions?q=lunch&minAmount=100').set('Cookie', [`sid=${aliceToken}`]),
    },
    {
      route: 'GET /transactions?favorite=true (F-15)',
      fail: () => vi.spyOn(transactionService, 'listTransactions').mockRejectedValue(unexpectedFailure()),
      send: () => request(app).get('/api/v1/transactions?favorite=true').set('Cookie', [`sid=${aliceToken}`]),
    },
    {
      route: 'PATCH /transactions/:id/favorite (F-15)',
      fail: () => vi.spyOn(transactionService, 'setFavorite').mockRejectedValue(unexpectedFailure()),
      send: () =>
        request(app)
          .patch(`/api/v1/transactions/${paymentId}/favorite`)
          .set('Origin', TEST_ORIGIN)
          .set('Cookie', [`sid=${aliceToken}`])
          .send({ isFavorite: true }),
    },
    {
      route: 'GET /summary/categories (F-16)',
      fail: () => vi.spyOn(summaryService, 'getCategories').mockRejectedValue(unexpectedFailure()),
      send: () => request(app).get('/api/v1/summary/categories').set('Cookie', [`sid=${aliceToken}`]),
    },
    {
      route: 'GET /summary/monthly (F-16)',
      fail: () => vi.spyOn(summaryService, 'getMonthly').mockRejectedValue(unexpectedFailure()),
      send: () => request(app).get('/api/v1/summary/monthly').set('Cookie', [`sid=${aliceToken}`]),
    },
    {
      route: 'POST /admin/users (F-17)',
      fail: () => vi.spyOn(adminService, 'createUser').mockRejectedValue(unexpectedFailure()),
      send: () =>
        request(app)
          .post('/api/v1/admin/users')
          .set('Origin', TEST_ORIGIN)
          .set('Cookie', [`sid=${adminToken}`])
          .send({ email: 'carol@example.test', displayName: 'Carol', password: 'hardening-test-value' }),
    },
  ];

  for (const { route, fail, send } of cases) {
    it(`TEST-18.5 (AC-18.5): ${route}: an unexpected error returns the safe 500 body with X-Request-Id and no stack, SQL or path`, async () => {
      fail();
      const res = await send();

      expect(res.status).toBe(500);
      expect(res.body).toEqual({
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected internal error occurred. Please contact support.',
        },
      });
      expect(res.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
      for (const leak of LEAKS) {
        expect(res.text, `response leaks "${leak}"`).not.toContain(leak);
      }
    });
  }
});
