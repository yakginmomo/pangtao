import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../../server/src/app.js';
import { prisma } from '../../server/src/prisma.js';
import { resetDatabase, createTestSession } from '../helpers/db.helper.js';
import { clearRateLimitStore } from '../../server/src/middleware/rate-limit.middleware.js';
import { bangkokDate, insertAccount, insertSearchLedger } from '../helpers/ledger.helper.js';

const TRANSACTIONS_URL = '/api/v1/transactions';

interface HistoryLine {
  id: string;
  targetAccountId: string;
  targetAccountName: string;
  amount: number;
  note: string | null;
}

interface HistoryItem {
  id: string;
  kind: string;
  totalAmount: number;
  memo: string | null;
  isFavorite: boolean;
  voidedAt: string | null;
  lines: HistoryLine[];
}

// f-07 1.4: the item shape is unchanged by filtering (S3-D2).
const ITEM_KEYS = ['accountId', 'accountName', 'createdAt', 'id', 'isFavorite', 'kind', 'lines', 'memo', 'totalAmount', 'txnDate', 'updatedAt', 'voidedAt'];

describe('F-14 Search and Filter History (STS)', () => {
  let seededUsers: Awaited<ReturnType<typeof resetDatabase>>;
  let aliceToken: string;
  let bobToken: string;
  let adminToken: string;
  let ledger: Awaited<ReturnType<typeof insertSearchLedger>>;
  // Search ledger transactions (1) to (6), Sprint 3 README §6.
  let t: Record<1 | 2 | 3 | 4 | 5 | 6, string>;

  const get = (path: string, token: string | null) => {
    const req = request(app).get(`${TRANSACTIONS_URL}${path}`);
    return token ? req.set('Cookie', [`sid=${token}`]) : req;
  };

  const itemIds = (body: { items: HistoryItem[] }) => body.items.map((item) => item.id);

  beforeEach(async () => {
    await clearRateLimitStore();
    seededUsers = await resetDatabase();
    aliceToken = await createTestSession(seededUsers.alice.id);
    bobToken = await createTestSession(seededUsers.bob.id);
    adminToken = await createTestSession(seededUsers.admin.id);
    ledger = await insertSearchLedger(seededUsers.alice.id, seededUsers.bob.id);
    t = {
      1: ledger.openingTransactionId,
      2: ledger.salaryTransactionId,
      3: ledger.cardChargeTransactionId,
      4: ledger.repaymentTransactionId,
      5: ledger.transferTransactionId,
      6: ledger.voidedTransactionId,
    };
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('TEST-14.1 (AC-14.1): from and to return the inclusive date range, newest first, with total counting it', async () => {
    const range = await get(`?from=${bangkokDate(-10)}&to=${bangkokDate(-2)}`, aliceToken);
    expect(range.status).toBe(200);
    expect(range.body.total).toBe(3);
    expect(itemIds(range.body)).toEqual([t[5], t[4], t[3]]);

    const fromOnly = await get(`?from=${bangkokDate(-1)}`, aliceToken);
    expect(fromOnly.status).toBe(200);
    expect(fromOnly.body.total).toBe(1);
    expect(itemIds(fromOnly.body)).toEqual([t[6]]);

    const toOnly = await get(`?to=${bangkokDate(-30)}`, aliceToken);
    expect(toOnly.status).toBe(200);
    expect(toOnly.body.total).toBe(1);
    expect(itemIds(toOnly.body)).toEqual([t[1]]);
  });

  it('TEST-14.2 (AC-14.2): accountId matches the source or any line target, including opening balances and transfers in', async () => {
    const wallet = await get(`?accountId=${ledger.ids['Wallet']}`, aliceToken);
    expect(wallet.status).toBe(200);
    expect(wallet.body.total).toBe(2);
    expect(itemIds(wallet.body)).toEqual([t[6], t[5]]);

    const bank = await get(`?accountId=${ledger.ids['Bank Account']}`, aliceToken);
    expect(bank.status).toBe(200);
    expect(bank.body.total).toBe(4);
    expect(itemIds(bank.body)).toEqual([t[5], t[4], t[2], t[1]]);

    const card = await get(`?accountId=${ledger.ids['Credit Card']}`, aliceToken);
    expect(card.status).toBe(200);
    expect(card.body.total).toBe(2);
    expect(itemIds(card.body)).toEqual([t[4], t[3]]);

    // BR-14: an archived account can still be filtered; it has no rows here.
    const archivedId = await insertAccount(seededUsers.alice.id, {
      name: 'Old Wallet',
      type: 'CASH',
      subtype: 'WALLET',
      isArchived: true,
    });
    const archived = await get(`?accountId=${archivedId}`, aliceToken);
    expect(archived.status).toBe(200);
    expect(archived.body.total).toBe(0);
    expect(archived.body.items).toEqual([]);
  });

  it('TEST-14.3 (AC-14.3): categoryId returns whole transactions with a line targeting the category', async () => {
    const dining = await get(`?categoryId=${ledger.ids['Dining']}`, aliceToken);
    expect(dining.status).toBe(200);
    expect(dining.body.total).toBe(2);
    expect(itemIds(dining.body)).toEqual([t[6], t[3]]);
    const [voided, cardCharge] = dining.body.items as HistoryItem[];
    expect(voided.voidedAt).not.toBeNull();
    // Whole transaction: both lines of (3), not only the Dining one.
    expect(cardCharge.lines.map((line) => line.targetAccountName)).toEqual(['Dining', 'Groceries']);
    expect(cardCharge.lines.map((line) => line.amount)).toEqual([70_000, 50_000]);

    const salary = await get(`?categoryId=${ledger.ids['Salary']}`, aliceToken);
    expect(salary.status).toBe(200);
    expect(salary.body.total).toBe(1);
    expect(itemIds(salary.body)).toEqual([t[2]]);

    const groceries = await get(`?categoryId=${ledger.ids['Groceries']}`, aliceToken);
    expect(groceries.status).toBe(200);
    expect(groceries.body.total).toBe(1);
    expect(itemIds(groceries.body)).toEqual([t[3]]);
  });

  it('TEST-14.4 (AC-14.4): q searches memo and line notes, ignoring case, with % and _ matched literally', async () => {
    const lunch = await get('?q=lunch', aliceToken);
    expect(lunch.status).toBe(200);
    expect(lunch.body.total).toBe(1);
    expect(itemIds(lunch.body)).toEqual([t[3]]);

    const salary = await get('?q=SALARY', aliceToken);
    expect(salary.status).toBe(200);
    expect(itemIds(salary.body)).toEqual([t[2]]);

    const percent = await get('?q=%25', aliceToken);
    expect(percent.status).toBe(200);
    expect(percent.body.total).toBe(1);
    expect(itemIds(percent.body)).toEqual([t[5]]);

    const underscore = await get('?q=_', aliceToken);
    expect(underscore.status).toBe(200);
    expect(underscore.body.total).toBe(0);
    expect(underscore.body.items).toEqual([]);

    const topUp = await get('?q=top%20up', aliceToken);
    expect(topUp.status).toBe(200);
    expect(itemIds(topUp.body)).toEqual([t[5]]);
  });

  it('TEST-14.5 (AC-14.5): minAmount and maxAmount are an inclusive range on the total in satang', async () => {
    const between = await get('?minAmount=80000&maxAmount=120000', aliceToken);
    expect(between.status).toBe(200);
    expect(between.body.total).toBe(2);
    expect(itemIds(between.body)).toEqual([t[4], t[3]]);

    const atLeast = await get('?minAmount=1000000', aliceToken);
    expect(atLeast.status).toBe(200);
    expect(atLeast.body.total).toBe(3);
    expect(itemIds(atLeast.body)).toEqual([t[5], t[2], t[1]]);

    const atMost = await get('?maxAmount=15000', aliceToken);
    expect(atMost.status).toBe(200);
    expect(atMost.body.total).toBe(1);
    expect(itemIds(atMost.body)).toEqual([t[6]]);
  });

  it('TEST-14.6 (AC-14.6): filters combine by AND, total/limit/offset describe the filtered set, and no filter is the F-07 response', async () => {
    await prisma.transaction.update({ where: { id: t[3] }, data: { isFavorite: true } });

    const combined = await get(`?categoryId=${ledger.ids['Dining']}&q=lunch&from=${bangkokDate(-10)}`, aliceToken);
    expect(combined.status).toBe(200);
    expect(combined.body.total).toBe(1);
    expect(itemIds(combined.body)).toEqual([t[3]]);

    const firstPage = await get(`?accountId=${ledger.ids['Bank Account']}&limit=1`, aliceToken);
    expect(firstPage.status).toBe(200);
    expect(firstPage.body).toMatchObject({ total: 4, limit: 1, offset: 0 });
    expect(itemIds(firstPage.body)).toEqual([t[5]]);

    const secondPage = await get(`?accountId=${ledger.ids['Bank Account']}&limit=1&offset=1`, aliceToken);
    expect(secondPage.status).toBe(200);
    expect(secondPage.body).toMatchObject({ total: 4, limit: 1, offset: 1 });
    expect(itemIds(secondPage.body)).toEqual([t[4]]);

    const favoriteDining = await get(`?categoryId=${ledger.ids['Dining']}&favorite=true`, aliceToken);
    expect(favoriteDining.status).toBe(200);
    expect(favoriteDining.body.total).toBe(1);
    expect(itemIds(favoriteDining.body)).toEqual([t[3]]);

    // A voided transaction that matches is included and marked (BR-12).
    const voidedMatch = await get('?q=coffee', aliceToken);
    expect(voidedMatch.status).toBe(200);
    expect(voidedMatch.body.total).toBe(1);
    expect((voidedMatch.body.items as HistoryItem[])[0].voidedAt).not.toBeNull();

    // No filter: the F-07 TEST-07.1 shape (S3-D2).
    const all = await get('', aliceToken);
    expect(all.status).toBe(200);
    expect(Object.keys(all.body).sort()).toEqual(['items', 'limit', 'offset', 'total']);
    expect(all.body).toMatchObject({ total: 6, limit: 50, offset: 0 });
    expect(itemIds(all.body)).toEqual([t[6], t[5], t[4], t[3], t[2], t[1]]);
    for (const item of all.body.items as HistoryItem[]) {
      expect(Object.keys(item).sort()).toEqual(ITEM_KEYS);
    }
  });

  it('TEST-14.7 (AC-14.7): an invalid filter returns 400 VALIDATION_ERROR naming the parameter', async () => {
    const cases: Array<[string, string]> = [
      [`?from=${bangkokDate(-2)}&to=${bangkokDate(-10)}`, 'from'],
      ['?minAmount=200&maxAmount=100', 'minAmount'],
      ['?accountId=abc', 'accountId'],
      [`?accountId=${ledger.ids['Salary']}`, 'accountId'],
      [`?categoryId=${ledger.ids['Wallet']}`, 'categoryId'],
      ['?q=', 'q'],
      [`?q=${'a'.repeat(101)}`, 'q'],
      ['?minAmount=1.5', 'minAmount'],
      ['?minAmount=-1', 'minAmount'],
      ['?q=a&q=b', 'q'],
      ['?page=2', 'page'],
    ];

    for (const [query, field] of cases) {
      const res = await get(query, aliceToken);
      expect(res.status, query).toBe(400);
      expect(res.body.error.code, query).toBe('VALIDATION_ERROR');
      expect(res.body.error.details[0].field, query).toBe(field);
      expect(res.body.items, query).toBeUndefined();
      if (field !== 'page') {
        // A known filter parameter is validated, not rejected as an unknown field.
        expect(res.body.error.details[0].issue, query).not.toMatch(/^Unknown field/);
      }
    }

    const incomeAsAccount = await get(`?accountId=${ledger.ids['Salary']}`, aliceToken);
    expect(incomeAsAccount.body.error.details[0].issue).toBe('use categoryId for income and expense accounts');

    // Whitespace-only text is empty after trimming.
    const blank = await get('?q=%20%20', aliceToken);
    expect(blank.status).toBe(400);
    expect(blank.body.error.details[0].field).toBe('q');

    // An amount above 100,000,000.00 THB is out of range.
    const tooLarge = await get('?maxAmount=10000000001', aliceToken);
    expect(tooLarge.status).toBe(400);
    expect(tooLarge.body.error.details[0].field).toBe('maxAmount');
  });

  it('TEST-14.8 (AC-14.8): another user\'s account is 404, no filter leaks another user\'s rows, Admin 403 and anonymous 401', async () => {
    const aliceIds = Object.values(t);
    const noAliceRows = (body: unknown) => {
      const text = JSON.stringify(body);
      for (const id of aliceIds) expect(text).not.toContain(id);
    };

    const bobCategory = await get(`?categoryId=${ledger.ids['Dining']}`, bobToken);
    expect(bobCategory.status).toBe(404);
    expect(bobCategory.body.error.code).toBe('NOT_FOUND');
    noAliceRows(bobCategory.body);

    const bobAccount = await get(`?accountId=${ledger.ids['Bank Account']}`, bobToken);
    expect(bobAccount.status).toBe(404);
    expect(bobAccount.body.error.code).toBe('NOT_FOUND');
    noAliceRows(bobAccount.body);

    const bobText = await get('?q=lunch', bobToken);
    expect(bobText.status).toBe(200);
    expect(bobText.body.total).toBe(1);
    expect(itemIds(bobText.body)).toEqual([ledger.bobPaymentTransactionId]);
    noAliceRows(bobText.body);

    const admin = await get('?q=lunch', adminToken);
    expect(admin.status).toBe(403);
    expect(admin.body.error.code).toBe('FORBIDDEN');
    noAliceRows(admin.body);

    const anonymous = await get('?q=lunch', null);
    expect(anonymous.status).toBe(401);
    expect(anonymous.body.error.code).toBe('UNAUTHENTICATED');
    noAliceRows(anonymous.body);
  });
});
