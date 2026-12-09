import util from 'util';
import { describe, it, expect, beforeEach, afterAll, vi } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';
import { Prisma } from '@prisma/client';
import { app } from '../../server/src/app.js';
import { prisma } from '../../server/src/prisma.js';
import { resetDatabase, createTestSession } from '../helpers/db.helper.js';
import { clearRateLimitStore } from '../../server/src/middleware/rate-limit.middleware.js';

// State-changing requests must carry an Origin (NFR-10); act as the Vite dev origin.
const TEST_ORIGIN = 'http://localhost:3000';
const get = (url: string) => request(app).get(url).set('Origin', TEST_ORIGIN);
const post = (url: string) => request(app).post(url).set('Origin', TEST_ORIGIN);

const CREATE_URL = '/api/v1/admin/users';

// f-17 §2.1: the 201 body is the F-02 profile and nothing else.
const PROFILE_FIELDS = ['createdAt', 'displayName', 'email', 'id', 'isActive', 'role'];

// Test-only values built here (f-17 §4): not real credentials.
const makePassword = (length: number, prefix = 'api-pw-') => prefix.padEnd(length, 'z');
const INITIAL_PASSWORD = makePassword(14);

const carolBody = (overrides: Record<string, unknown> = {}) => ({
  email: 'carol@example.test',
  displayName: 'Carol',
  password: INITIAL_PASSWORD,
  ...overrides,
});

describe('F-17 Administrator Creates a User (STS)', () => {
  let seededUsers: Awaited<ReturnType<typeof resetDatabase>>;
  let adminToken: string;
  let aliceToken: string;

  const createAs = (token: string, body: Record<string, unknown>) =>
    post(CREATE_URL).set('Cookie', [`sid=${token}`]).send(body);

  beforeEach(async () => {
    await clearRateLimitStore();
    seededUsers = await resetDatabase();
    adminToken = await createTestSession(seededUsers.admin.id);
    aliceToken = await createTestSession(seededUsers.alice.id);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('TEST-17.1 (AC-17.1): Admin creates a user and receives 201 with the profile only; the user is listed and the stored hash is bcrypt cost >= 12', async () => {
    const res = await createAs(adminToken, carolBody());

    expect(res.status).toBe(201);
    expect(Object.keys(res.body.user).sort()).toEqual(PROFILE_FIELDS);
    expect(res.body.user).toMatchObject({
      email: 'carol@example.test',
      displayName: 'Carol',
      role: 'USER',
      isActive: true,
    });
    expect(res.text).not.toContain(INITIAL_PASSWORD);
    expect(res.text).not.toContain('passwordHash');

    const list = await get('/api/v1/admin/users').set('Cookie', [`sid=${adminToken}`]);
    expect(list.status).toBe(200);
    expect(list.body.total).toBe(4);
    expect(list.body.items.map((u: { email: string }) => u.email)).toContain('carol@example.test');

    const row = await prisma.user.findUniqueOrThrow({
      where: { email: 'carol@example.test' },
      select: { id: true, passwordHash: true, role: true, isActive: true },
    });
    expect(row.id).toBe(res.body.user.id);
    const cost = /^\$2[aby]\$(\d{2})\$/.exec(row.passwordHash);
    expect(cost).not.toBeNull();
    expect(Number(cost?.[1])).toBeGreaterThanOrEqual(12);
    expect(row.passwordHash).not.toBe(INITIAL_PASSWORD);
    expect(await bcrypt.compare(INITIAL_PASSWORD, row.passwordHash)).toBe(true);

    // S3-D5 / BR-02: the Administrator creates no session, account or transaction for the user.
    expect(await prisma.session.count({ where: { userId: row.id } })).toBe(0);
    expect(await prisma.account.count({ where: { userId: row.id } })).toBe(0);
    expect(await prisma.transaction.count({ where: { userId: row.id } })).toBe(0);
  });

  it('TEST-17.2 (AC-17.2): The new user logs in with the initial password, has no accounts and is refused the admin list', async () => {
    const created = await createAs(adminToken, carolBody());
    expect(created.status).toBe(201);

    const login = await post('/api/v1/auth/login').send({ email: 'carol@example.test', password: INITIAL_PASSWORD });
    expect(login.status).toBe(200);
    expect(login.body.user.role).toBe('USER');
    const cookie = login.headers['set-cookie'] as unknown as string[];
    expect(cookie?.[0]).toContain('sid=');

    const accounts = await get('/api/v1/accounts').set('Cookie', cookie);
    expect(accounts.status).toBe(200);
    expect(accounts.body).toEqual({ items: [] });

    const adminList = await get('/api/v1/admin/users').set('Cookie', cookie);
    expect(adminList.status).toBe(403);
    expect(adminList.body.error.code).toBe('FORBIDDEN');
  });

  it('TEST-17.3 (AC-17.3): The email is stored trimmed and lower-cased; a duplicate in any case is 409 EMAIL_EXISTS; a concurrent duplicate gives one 201 and one 409', async () => {
    const created = await createAs(adminToken, carolBody({ email: '  Carol@Example.TEST ' }));
    expect(created.status).toBe(201);
    expect(created.body.user.email).toBe('carol@example.test');
    expect(await prisma.user.count({ where: { email: 'carol@example.test' } })).toBe(1);

    const countBefore = await prisma.user.count();
    for (const email of ['alice@example.test', 'ALICE@example.test']) {
      const duplicate = await createAs(adminToken, carolBody({ email, displayName: 'Another Alice' }));
      expect(duplicate.status).toBe(409);
      expect(duplicate.body.error.code).toBe('EMAIL_EXISTS');
      expect(duplicate.text).not.toContain(INITIAL_PASSWORD);
    }
    expect(await prisma.user.count()).toBe(countBefore);
    // The existing Alice is untouched.
    const alice = await prisma.user.findUniqueOrThrow({ where: { email: 'alice@example.test' } });
    expect(alice.displayName).toBe('Alice User');

    const daveBody = carolBody({ email: 'dave@example.test', displayName: 'Dave' });
    const [first, second] = await Promise.all([createAs(adminToken, daveBody), createAs(adminToken, daveBody)]);
    expect([first.status, second.status].sort()).toEqual([201, 409]);
    const conflict = first.status === 409 ? first : second;
    expect(conflict.body.error.code).toBe('EMAIL_EXISTS');
    expect(await prisma.user.count({ where: { email: 'dave@example.test' } })).toBe(1);
  });

  it('AC-17.3: a unique-index violation on the insert (a concurrent duplicate) is 409 EMAIL_EXISTS, never a 500, and saves nothing', async () => {
    // The parallel requests in TEST-17.3 do not reliably collide, so the violation the
    // unique index raises when a duplicate slips past the check is produced directly here.
    const violation = new Prisma.PrismaClientKnownRequestError('Unique constraint failed on the fields: (`email`)', {
      code: 'P2002',
      clientVersion: 'test',
      meta: { target: ['email'] },
    });
    const spy = vi.spyOn(prisma, '$transaction').mockRejectedValueOnce(violation);
    try {
      const res = await createAs(adminToken, carolBody({ email: 'erin@example.test', displayName: 'Erin' }));
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EMAIL_EXISTS');
      expect(res.text).not.toContain(INITIAL_PASSWORD);
      expect(spy).toHaveBeenCalledTimes(1);
    } finally {
      spy.mockRestore();
    }
    expect(await prisma.user.count({ where: { email: 'erin@example.test' } })).toBe(0);
  });

  it('AC-17.3 (f-17 §1 order of checks): an existing email is refused by the check, before any insert is attempted', async () => {
    type UserDelegate = Prisma.TransactionClient['user'];
    type TransactionCallback = (tx: Prisma.TransactionClient) => Promise<unknown>;
    const realTransaction = prisma.$transaction.bind(prisma) as unknown as (fn: TransactionCallback) => Promise<unknown>;
    let createCalls = 0;

    // Run the real transaction, but count every `tx.user.create` the service makes.
    const countingClient = (tx: Prisma.TransactionClient): Prisma.TransactionClient =>
      new Proxy(tx, {
        get(target, prop) {
          const value = Reflect.get(target, prop);
          if (prop !== 'user') return value;
          return new Proxy(value as UserDelegate, {
            get(users, method) {
              if (method === 'create') {
                return (...args: Parameters<UserDelegate['create']>) => {
                  createCalls += 1;
                  return users.create(...args);
                };
              }
              return Reflect.get(users, method);
            },
          });
        },
      });
    const spy = vi
      .spyOn(prisma, '$transaction')
      .mockImplementation(((fn: TransactionCallback) => realTransaction((tx) => fn(countingClient(tx)))) as unknown as typeof prisma.$transaction);

    try {
      const duplicate = await createAs(adminToken, carolBody({ email: 'ALICE@example.test', displayName: 'Another Alice' }));
      expect(duplicate.status).toBe(409);
      expect(duplicate.body.error.code).toBe('EMAIL_EXISTS');
      expect(createCalls).toBe(0);

      // Control: the same wrapper does see the insert for a new email.
      const created = await createAs(adminToken, carolBody());
      expect(created.status).toBe(201);
      expect(createCalls).toBe(1);
    } finally {
      spy.mockRestore();
    }
  });

  it('TEST-17.4 (AC-17.4): Each invalid body is 400 VALIDATION_ERROR naming the field, saves nothing and never contains the password', async () => {
    const cases: Array<{ body: Record<string, unknown>; field: string; password: string }> = [
      { body: { displayName: 'Carol', password: INITIAL_PASSWORD }, field: 'email', password: INITIAL_PASSWORD },
      { body: carolBody({ email: 'carol' }), field: 'email', password: INITIAL_PASSWORD },
      { body: carolBody({ displayName: '   ' }), field: 'displayName', password: INITIAL_PASSWORD },
      { body: carolBody({ displayName: 'n'.repeat(101) }), field: 'displayName', password: INITIAL_PASSWORD },
      { body: carolBody({ password: makePassword(11) }), field: 'password', password: makePassword(11) },
      { body: carolBody({ password: makePassword(129) }), field: 'password', password: makePassword(129) },
      { body: carolBody({ password: 'Carol@example.test' }), field: 'password', password: 'Carol@example.test' },
      { body: carolBody({ role: 'ADMIN' }), field: 'role', password: INITIAL_PASSWORD },
      { body: carolBody({ isActive: false }), field: 'isActive', password: INITIAL_PASSWORD },
    ];

    const countBefore = await prisma.user.count();
    for (const { body, field, password } of cases) {
      const res = await createAs(adminToken, body);
      expect(res.status, `field ${field}`).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.details[0].field).toBe(field);
      expect(res.text).not.toContain(password);
    }
    expect(await prisma.user.count()).toBe(countBefore);
    expect(await prisma.user.count({ where: { email: 'carol@example.test' } })).toBe(0);
  });

  it('TEST-17.5 (AC-17.5): A User gets 403, anonymous 401, a wrong Origin 403 and a non-JSON body 415; nothing is saved', async () => {
    const countBefore = await prisma.user.count();

    const asAlice = await createAs(aliceToken, carolBody());
    expect(asAlice.status).toBe(403);
    expect(asAlice.body.error.code).toBe('FORBIDDEN');

    const anonymous = await post(CREATE_URL).send(carolBody());
    expect(anonymous.status).toBe(401);
    expect(anonymous.body.error.code).toBe('UNAUTHENTICATED');

    const wrongOrigin = await request(app)
      .post(CREATE_URL)
      .set('Origin', 'https://evil.example')
      .set('Cookie', [`sid=${adminToken}`])
      .send(carolBody());
    expect(wrongOrigin.status).toBe(403);
    expect(wrongOrigin.body.error.code).toBe('FORBIDDEN');

    const nonJson = await post(CREATE_URL)
      .set('Cookie', [`sid=${adminToken}`])
      .set('Content-Type', 'text/plain')
      .send(JSON.stringify(carolBody()));
    expect(nonJson.status).toBe(415);
    expect(nonJson.body.error.code).toBe('UNSUPPORTED_MEDIA_TYPE');

    expect(await prisma.user.count()).toBe(countBefore);
    expect(await prisma.user.count({ where: { email: 'carol@example.test' } })).toBe(0);

    // The same body is accepted from the Administrator, so the refusals above came from the guards.
    const accepted = await createAs(adminToken, carolBody());
    expect(accepted.status).toBe(201);
  });

  it('TEST-17.6 (AC-17.6): No server log line written during a successful or rejected create contains the password', async () => {
    const rejectedPassword = makePassword(11, 'short-');
    const consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) => vi.spyOn(console, method));
    const stdoutSpy = vi.spyOn(process.stdout, 'write');
    const stderrSpy = vi.spyOn(process.stderr, 'write');

    let captured: string;
    try {
      const created = await createAs(adminToken, carolBody());
      const rejected = await createAs(adminToken, carolBody({ email: 'dave@example.test', password: rejectedPassword }));
      expect(created.status).toBe(201);
      expect(rejected.status).toBe(400);
    } finally {
      const lines = [
        ...consoleSpies.flatMap((spy) =>
          spy.mock.calls.map((args) => args.map((arg) => (typeof arg === 'string' ? arg : util.inspect(arg, { depth: 10 }))).join(' '))
        ),
        ...[stdoutSpy, stderrSpy].flatMap((spy) => spy.mock.calls.map((args) => String(args[0]))),
      ];
      captured = lines.join('\n');
      for (const spy of [...consoleSpies, stdoutSpy, stderrSpy]) spy.mockRestore();
    }

    expect(captured).not.toContain(INITIAL_PASSWORD);
    expect(captured).not.toContain(rejectedPassword);
  });
});
