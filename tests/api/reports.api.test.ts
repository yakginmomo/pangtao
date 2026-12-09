import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../../server/src/app.js';
import { prisma } from '../../server/src/prisma.js';
import { resetDatabase, createTestSession } from '../helpers/db.helper.js';
import { clearRateLimitStore } from '../../server/src/middleware/rate-limit.middleware.js';
import {
  bangkokDate,
  insertAccount,
  insertSearchLedger,
  insertTransaction,
  loadLedger,
} from '../helpers/ledger.helper.js';
import { currentMonthRange } from '../../server/src/utils/date.util.js';
import { computeExpenseByAccount } from '../../server/src/services/summary.engine.js';

const TEST_ORIGIN = 'http://localhost:3000';
const CATEGORIES_URL = '/api/v1/summary/categories';
const MONTHLY_URL = '/api/v1/summary/monthly';
const SUMMARY_URL = '/api/v1/summary/income-expense';
const TRANSACTIONS_URL = '/api/v1/transactions';

interface CategoryItem {
  accountId: string;
  name: string;
  isArchived: boolean;
  amount: number;
  shareBasisPoints: number;
}

interface CategoriesResponse {
  from: string;
  to: string;
  total: number;
  items: CategoryItem[];
}

interface MonthRow {
  month: number;
  income: number;
  expense: number;
  net: number;
}

interface MonthlyResponse {
  year: number;
  months: MonthRow[];
  totals: { income: number; expense: number; net: number };
}

/** First and last day of `month` (1–12) in `year`, as F-08 range bounds. */
function monthBounds(year: number, month: number): { from: string; to: string } {
  const pad = (value: number) => String(value).padStart(2, '0');
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return { from: `${year}-${pad(month)}-01`, to: `${year}-${pad(month)}-${pad(lastDay)}` };
}

describe('F-16 Category Summary and Monthly Report (STS)', () => {
  let seededUsers: Awaited<ReturnType<typeof resetDatabase>>;
  let aliceToken: string;
  let bobToken: string;
  let adminToken: string;
  let ledger: Awaited<ReturnType<typeof insertSearchLedger>>;

  const as = (token: string | null) => {
    const cookie = token ? [`sid=${token}`] : [];
    return {
      get: (url: string) => request(app).get(url).set('Origin', TEST_ORIGIN).set('Cookie', cookie),
      post: (url: string) => request(app).post(url).set('Origin', TEST_ORIGIN).set('Cookie', cookie),
      patch: (url: string) => request(app).patch(url).set('Origin', TEST_ORIGIN).set('Cookie', cookie),
    };
  };

  const categories = async (token: string, from: string, to: string): Promise<CategoriesResponse> => {
    const res = await as(token).get(`${CATEGORIES_URL}?from=${from}&to=${to}`);
    expect(res.status).toBe(200);
    return res.body as CategoriesResponse;
  };

  const f08 = async (token: string, from: string, to: string) => {
    const res = await as(token).get(`${SUMMARY_URL}?from=${from}&to=${to}`);
    expect(res.status).toBe(200);
    // The totals only: F-08 also echoes `from` and `to`.
    const { income, expense, net } = res.body as { income: number; expense: number; net: number };
    return { income, expense, net };
  };

  const monthly = async (token: string, year: number): Promise<MonthlyResponse> => {
    const res = await as(token).get(`${MONTHLY_URL}?year=${year}`);
    expect(res.status).toBe(200);
    return res.body as MonthlyResponse;
  };

  beforeEach(async () => {
    await clearRateLimitStore();
    seededUsers = await resetDatabase();
    aliceToken = await createTestSession(seededUsers.alice.id);
    bobToken = await createTestSession(seededUsers.bob.id);
    adminToken = await createTestSession(seededUsers.admin.id);
    ledger = await insertSearchLedger(seededUsers.alice.id, seededUsers.bob.id);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('TEST-16.1 (AC-16.1): lists Expense accounts with spending, largest first, with shares; total equals the F-08 expense', async () => {
    const from = bangkokDate(-30);
    const to = bangkokDate(0);
    const body = await categories(aliceToken, from, to);

    expect(body).toEqual({
      from,
      to,
      total: 120_000,
      items: [
        { accountId: ledger.ids['Dining'], name: 'Dining', isArchived: false, amount: 70_000, shareBasisPoints: 5833 },
        { accountId: ledger.ids['Groceries'], name: 'Groceries', isArchived: false, amount: 50_000, shareBasisPoints: 4167 },
      ],
    });
    expect(body.total).toBe((await f08(aliceToken, from, to)).expense);
  });

  it('TEST-16.2 (AC-16.2): voids, transfers, loans, repayments, openings and income add nothing; an archived category is marked', async () => {
    const aliceId = seededUsers.alice.id;
    const loanToBob = await insertAccount(aliceId, { name: 'Loan to Bob', type: 'LOAN_GIVEN' });
    const today = bangkokDate(0);
    await insertTransaction(aliceId, {
      kind: 'PAYMENT',
      accountId: ledger.ids['Bank Account'],
      date: today,
      total: 30_000,
      lines: [{ targetAccountId: ledger.ids['Electricity'], amount: 30_000 }],
    });
    await prisma.account.update({ where: { id: ledger.ids['Electricity'] }, data: { isArchived: true } });
    await insertTransaction(aliceId, {
      kind: 'PAYMENT',
      accountId: ledger.ids['Bank Account'],
      date: today,
      total: 20_000,
      lines: [{ targetAccountId: loanToBob, amount: 20_000 }],
    });
    await insertTransaction(aliceId, {
      kind: 'RECEIPT',
      accountId: ledger.ids['Bank Account'],
      date: today,
      total: 5_000,
      lines: [{ targetAccountId: loanToBob, amount: 5_000 }],
    });

    const body = await categories(aliceToken, bangkokDate(-30), today);
    expect(body.total).toBe(150_000);
    expect(body.items.map((item) => [item.name, item.amount, item.isArchived])).toEqual([
      ['Dining', 70_000, false],
      ['Groceries', 50_000, false],
      ['Electricity', 30_000, true],
    ]);
    expect(body.items.map((item) => item.shareBasisPoints)).toEqual([4667, 3333, 2000]);
    expect(body.items.some((item) => item.name === 'Salary' || item.name === 'Loan to Bob')).toBe(false);
  });

  it('TEST-16.3 (AC-16.3): shares sum to exactly 10,000; a range with no Expense lines is empty with total 0', async () => {
    const body = await categories(aliceToken, bangkokDate(-30), bangkokDate(0));
    expect(body.items.reduce((sum, item) => sum + item.shareBasisPoints, 0)).toBe(10_000);

    // T−30 to T−11 holds only the opening balance (1) and the salary Receipt (2).
    const empty = await categories(aliceToken, bangkokDate(-30), bangkokDate(-11));
    expect(empty.items).toEqual([]);
    expect(empty.total).toBe(0);
  });

  it('TEST-16.4 (AC-16.4): twelve months equal F-08 per month and for the year; month-end and month-start rows fall in their own month', async () => {
    const aliceId = seededUsers.alice.id;
    await insertTransaction(aliceId, {
      kind: 'RECEIPT',
      accountId: ledger.ids['Bank Account'],
      date: '2025-01-31',
      total: 100_000,
      lines: [{ targetAccountId: ledger.ids['Salary'], amount: 100_000 }],
    });
    await insertTransaction(aliceId, {
      kind: 'PAYMENT',
      accountId: ledger.ids['Bank Account'],
      date: '2025-02-01',
      total: 40_000,
      lines: [{ targetAccountId: ledger.ids['Dining'], amount: 40_000 }],
    });
    await insertTransaction(aliceId, {
      kind: 'PAYMENT',
      accountId: ledger.ids['Bank Account'],
      date: '2025-12-31',
      total: 25_000,
      lines: [{ targetAccountId: ledger.ids['Groceries'], amount: 25_000 }],
    });
    await insertTransaction(aliceId, {
      kind: 'PAYMENT',
      accountId: ledger.ids['Bank Account'],
      date: '2025-03-15',
      total: 9_000,
      voided: true,
      lines: [{ targetAccountId: ledger.ids['Dining'], amount: 9_000 }],
    });

    const body = await monthly(aliceToken, 2025);
    expect(body.year).toBe(2025);
    expect(body.months.map((row) => row.month)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    const expected = new Map<number, [number, number]>([
      [1, [100_000, 0]],
      [2, [0, 40_000]],
      [12, [0, 25_000]],
    ]);
    for (const row of body.months) {
      const [income, expense] = expected.get(row.month) ?? [0, 0];
      expect(row, `month ${row.month}`).toEqual({ month: row.month, income, expense, net: income - expense });
      const bounds = monthBounds(2025, row.month);
      const summary = await f08(aliceToken, bounds.from, bounds.to);
      expect({ income: row.income, expense: row.expense, net: row.net }, `month ${row.month} vs F-08`).toEqual(summary);
    }
    expect(body.totals).toEqual({ income: 100_000, expense: 65_000, net: 35_000 });
    expect(body.totals).toEqual(await f08(aliceToken, '2025-01-01', '2025-12-31'));
  });

  it('TEST-16.5 (AC-16.5): defaults are the current Bangkok month and year; invalid parameters are 400 naming the parameter', async () => {
    const month = currentMonthRange();
    const defaults = await as(aliceToken).get(CATEGORIES_URL);
    expect(defaults.status).toBe(200);
    expect(defaults.body).toMatchObject({ from: month.from, to: month.to });

    const year = await as(aliceToken).get(MONTHLY_URL);
    expect(year.status).toBe(200);
    expect(year.body.year).toBe(Number(month.from.slice(0, 4)));
    expect(year.body.months).toHaveLength(12);

    const cases: Array<[string, string]> = [
      [`${CATEGORIES_URL}?from=${bangkokDate(-2)}&to=${bangkokDate(-10)}`, 'from'],
      [`${CATEGORIES_URL}?from=2025-02-30`, 'from'],
      [`${MONTHLY_URL}?year=1999`, 'year'],
      [`${MONTHLY_URL}?year=2101`, 'year'],
      [`${MONTHLY_URL}?year=2025.5`, 'year'],
      [`${MONTHLY_URL}?year=abc`, 'year'],
      [`${MONTHLY_URL}?year=2025&year=2026`, 'year'],
      [`${CATEGORIES_URL}?month=1`, 'month'],
      [`${MONTHLY_URL}?month=1`, 'month'],
    ];
    for (const [url, field] of cases) {
      const res = await as(aliceToken).get(url);
      expect(res.status, url).toBe(400);
      expect(res.body.error.code, url).toBe('VALIDATION_ERROR');
      expect(res.body.error.details[0].field, url).toBe(field);
      expect(res.body.items, url).toBeUndefined();
      expect(res.body.months, url).toBeUndefined();
    }
  });

  it('TEST-16.6 (AC-16.6): each report covers only the caller; Administrator 403 and anonymous 401', async () => {
    const bobCategories = await categories(bobToken, bangkokDate(-30), bangkokDate(0));
    expect(bobCategories).toMatchObject({
      total: 70_000,
      items: [{ accountId: ledger.bobIds!['Dining'], name: 'Dining', amount: 70_000, shareBasisPoints: 10_000 }],
    });
    expect(bobCategories.items).toHaveLength(1);

    const bobDate = bangkokDate(-3);
    const bobMonthly = await monthly(bobToken, Number(bobDate.slice(0, 4)));
    expect(bobMonthly.months[Number(bobDate.slice(5, 7)) - 1]).toMatchObject({ income: 0, expense: 70_000 });
    expect(bobMonthly.totals).toEqual({ income: 0, expense: 70_000, net: -70_000 });

    for (const url of [CATEGORIES_URL, MONTHLY_URL]) {
      const admin = await as(adminToken).get(url);
      expect(admin.status, url).toBe(403);
      expect(admin.body.error.code, url).toBe('FORBIDDEN');
      const anonymous = await as(null).get(url);
      expect(anonymous.status, url).toBe(401);
      expect(anonymous.body.error.code, url).toBe('UNAUTHENTICATED');
    }
  });

  it('TEST-16.7 (AC-16.7): after an edit, a void and a transfer the category total, the monthly expense and F-08 agree to the satang', async () => {
    const ids = ledger.ids;
    const edited = await as(aliceToken)
      .patch(`${TRANSACTIONS_URL}/${ledger.cardChargeTransactionId}`)
      .send({
        accountId: ids['Credit Card'],
        txnDate: bangkokDate(-10),
        totalAmount: 140_000,
        memo: 'Weekend',
        lines: [
          { targetAccountId: ids['Dining'], amount: 90_000, note: 'Team lunch' },
          { targetAccountId: ids['Groceries'], amount: 50_000 },
        ],
      });
    expect(edited.status).toBe(200);
    const voided = await as(aliceToken).post(`${TRANSACTIONS_URL}/${ledger.repaymentTransactionId}/void`);
    expect(voided.status).toBe(200);
    const transfer = await as(aliceToken)
      .post(TRANSACTIONS_URL)
      .send({
        kind: 'PAYMENT',
        accountId: ids['Bank Account'],
        txnDate: bangkokDate(0),
        totalAmount: 5_000,
        lines: [{ targetAccountId: ids['Wallet'], amount: 5_000 }],
      });
    expect(transfer.status).toBe(201);

    // The whole search ledger (T−30 to T): Dining 90,000 + Groceries 50,000; (6) stays voided.
    const from = bangkokDate(-30);
    const to = bangkokDate(0);
    const range = await categories(aliceToken, from, to);
    expect(range.total).toBe(140_000);
    expect(range.total).toBe((await f08(aliceToken, from, to)).expense);

    // The current month: category total = monthly expense for the month = F-08 expense.
    const month = currentMonthRange();
    const monthCategories = await categories(aliceToken, month.from, month.to);
    const year = await monthly(aliceToken, Number(month.from.slice(0, 4)));
    const monthRow = year.months[Number(month.from.slice(5, 7)) - 1];
    const monthF08 = await f08(aliceToken, month.from, month.to);
    expect(monthCategories.total).toBe(monthF08.expense);
    expect(monthRow.expense).toBe(monthF08.expense);
    expect(monthRow.income).toBe(monthF08.income);

    // U parity: the pure engine over the same ledger gives the same per-category amounts.
    const { accounts, transactions } = await loadLedger(seededUsers.alice.id);
    const engine = computeExpenseByAccount(accounts, transactions);
    expect(Object.fromEntries([...engine].map(([id, amount]) => [id, Number(amount)]))).toEqual(
      Object.fromEntries(range.items.map((item) => [item.accountId, item.amount]))
    );
  });
});
