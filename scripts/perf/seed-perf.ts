/**
 * F-18 §2.3 (NFR-07): builds the performance ledger in `<database>_perf`.
 *
 *   npm run perf:seed
 *
 * One User, perf@example.test, with the seed's nine accounts plus two Loan accounts and 10,000
 * transactions over the last 365 days: one opening balance per Cash and Loan account, about 63%
 * Payments with 1 to 3 lines, 26% Receipts and 11% transfers and loan movements; about 2% voided
 * and 5% favorites; memos and notes from a fixed word list. A fixed random seed makes every run
 * build the same ledger (only the dates move with today). Rows go straight into Postgres in batches,
 * so dates older than T-90 are allowed (as TEST-13.4 does).
 *
 * The password is PERF_PASSWORD, or SEED_DEFAULT_PASSWORD when that is not set; neither is printed.
 */
import { execSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { databaseName, mulberry32, PERF_EMAIL, usePerfDatabase } from './perf-db.js';

const TOTAL_TRANSACTIONS = 10_000;
const DAYS = 365;
const RANDOM_SEED = 18_334;
const BATCH = 1_000;

const WORDS = [
  'lunch', 'dinner', 'coffee', 'market', 'rent', 'bill', 'trip', 'gift', 'taxi', 'bus',
  'noodles', 'rice', 'fruit', 'snack', 'phone', 'internet', 'power', 'water', 'book', 'shirt',
  'shoes', 'movie', 'concert', 'birthday', 'office', 'school', 'pharmacy', 'clinic', 'fuel', 'parking',
] as const;

type Kind = 'PAYMENT' | 'RECEIPT' | 'OPENING_BALANCE';

interface Row {
  id: string;
  kind: Kind;
  accountId: string;
  date: string;
  lines: Array<{ targetAccountId: string; amount: bigint; note: string | null }>;
  total: bigint;
  voided: boolean;
  favorite: boolean;
  memo: string | null;
}

function shiftDate(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

async function main(): Promise<void> {
  const url = usePerfDatabase();
  const name = databaseName(url);
  console.log(`Migrating ${name} ...`);
  execSync('npx prisma migrate deploy', { env: { ...process.env, DATABASE_URL: url }, stdio: 'pipe' });

  // Imported after DATABASE_URL points at the performance database.
  const { prisma } = await import('../../server/src/prisma.js');
  const { requireEnv } = await import('../../server/src/env.js');
  const { SEED_ACCOUNTS } = await import('../../prisma/seed-accounts.js');
  const { todayInTimeZone } = await import('../../server/src/utils/date.util.js');
  const bcrypt = (await import('bcrypt')).default;

  const password = process.env.PERF_PASSWORD?.trim() ? process.env.PERF_PASSWORD : requireEnv('SEED_DEFAULT_PASSWORD');
  const cost = parseInt(process.env.BCRYPT_COST || '12', 10);
  const passwordHash = await bcrypt.hash(password!, cost);

  try {
    // Rebuild from nothing: the database holds only performance data.
    const existing = await prisma.user.findUnique({ where: { email: PERF_EMAIL }, select: { id: true } });
    if (existing) {
      await prisma.allocationLine.deleteMany({ where: { userId: existing.id } });
      await prisma.transaction.deleteMany({ where: { userId: existing.id } });
      await prisma.account.deleteMany({ where: { userId: existing.id } });
      await prisma.session.deleteMany({ where: { userId: existing.id } });
    }
    const user = await prisma.user.upsert({
      where: { email: PERF_EMAIL },
      update: { passwordHash, isActive: true, role: 'USER', displayName: 'Performance User' },
      create: { email: PERF_EMAIL, passwordHash, isActive: true, role: 'USER', displayName: 'Performance User' },
      select: { id: true },
    });
    const userId = user.id;

    await prisma.account.createMany({
      data: [
        ...SEED_ACCOUNTS.map((account) => ({ ...account, userId })),
        { userId, name: 'Loan to Ben', type: 'LOAN_GIVEN' as const, subtype: null },
        { userId, name: 'Loan from Mom', type: 'LOAN_TAKEN' as const, subtype: 'OTHER' as const },
      ],
    });
    const accounts = await prisma.account.findMany({ where: { userId }, select: { id: true, name: true, type: true } });
    const id = (accountName: string): string => {
      const found = accounts.find((account) => account.name === accountName);
      if (!found) throw new Error(`Missing account ${accountName}`);
      return found.id;
    };
    const wallet = id('Wallet');
    const bank = id('Bank Account');
    const card = id('Credit Card');
    const loanGiven = id('Loan to Ben');
    const loanTaken = id('Loan from Mom');
    const income = accounts.filter((account) => account.type === 'INCOME').map((account) => account.id);
    const expense = accounts.filter((account) => account.type === 'EXPENSE').map((account) => account.id);

    const rand = mulberry32(RANDOM_SEED);
    const pick = <T>(items: readonly T[]): T => items[Math.floor(rand() * items.length)];
    const satang = (minThb: number, maxThb: number): bigint =>
      BigInt(minThb * 100 + Math.floor(rand() * (maxThb - minThb) * 100));
    const memo = (): string | null => (rand() < 0.7 ? `${pick(WORDS)} ${pick(WORDS)}` : null);
    const note = (): string | null => (rand() < 0.3 ? pick(WORDS) : null);

    const today = todayInTimeZone();
    const firstDay = shiftDate(today, -(DAYS - 1));
    const rows: Row[] = [];

    // One opening balance per Cash and Loan account, the day before the window starts.
    const openingDate = shiftDate(firstDay, -1);
    const openings: Array<[string, bigint]> = [
      [wallet, 500_000n],
      [bank, 15_000_000n],
      [card, 1_200_000n],
      [loanGiven, 300_000n],
      [loanTaken, 2_000_000n],
    ];
    for (const [accountId, total] of openings) {
      rows.push({ id: randomUUID(), kind: 'OPENING_BALANCE', accountId, date: openingDate, lines: [], total, voided: false, favorite: false, memo: null });
    }

    const regular = TOTAL_TRANSACTIONS - rows.length;
    for (let i = 0; i < regular; i++) {
      // Spread evenly over the window: about 27 a day.
      const date = shiftDate(firstDay, Math.floor((i * DAYS) / regular));
      const roll = rand();
      let kind: Kind;
      let accountId: string;
      let lines: Row['lines'];

      if (roll < 0.63) {
        kind = 'PAYMENT';
        accountId = pick([wallet, wallet, bank, card]);
        const count = 1 + Math.floor(rand() * 3);
        lines = Array.from({ length: count }, () => ({ targetAccountId: pick(expense), amount: satang(20, 3_000), note: note() }));
      } else if (roll < 0.89) {
        kind = 'RECEIPT';
        accountId = pick([bank, bank, wallet]);
        const count = 1 + Math.floor(rand() * 2);
        lines = Array.from({ length: count }, () => ({ targetAccountId: pick(income), amount: satang(500, 60_000), note: note() }));
      } else {
        // Transfers and loan movements (F-10, F-11).
        const movement = pick(['transfer', 'card repayment', 'lend', 'repaid', 'borrow', 'repay'] as const);
        const amount = satang(100, 10_000);
        if (movement === 'transfer') {
          kind = 'PAYMENT';
          accountId = bank;
          lines = [{ targetAccountId: wallet, amount, note: null }];
        } else if (movement === 'card repayment') {
          kind = 'PAYMENT';
          accountId = bank;
          lines = [{ targetAccountId: card, amount, note: null }];
        } else if (movement === 'lend') {
          kind = 'PAYMENT';
          accountId = bank;
          lines = [{ targetAccountId: loanGiven, amount, note: null }];
        } else if (movement === 'repaid') {
          kind = 'RECEIPT';
          accountId = bank;
          lines = [{ targetAccountId: loanGiven, amount, note: null }];
        } else if (movement === 'borrow') {
          kind = 'RECEIPT';
          accountId = bank;
          lines = [{ targetAccountId: loanTaken, amount, note: null }];
        } else {
          kind = 'PAYMENT';
          accountId = bank;
          lines = [{ targetAccountId: loanTaken, amount, note: null }];
        }
      }

      const voided = rand() < 0.02;
      // F-15: a voided transaction cannot be a favorite.
      const favorite = !voided && rand() < 0.05;
      const total = lines.reduce((sum, line) => sum + line.amount, 0n);
      rows.push({ id: randomUUID(), kind, accountId, date, lines, total, voided, favorite, memo: memo() });
    }

    const voidedAt = new Date();
    for (let start = 0; start < rows.length; start += BATCH) {
      const batch = rows.slice(start, start + BATCH);
      await prisma.transaction.createMany({
        data: batch.map((row) => ({
          id: row.id,
          userId,
          kind: row.kind,
          accountId: row.accountId,
          txnDate: new Date(`${row.date}T00:00:00.000Z`),
          totalAmount: row.total,
          memo: row.memo,
          isFavorite: row.favorite,
          voidedAt: row.voided ? voidedAt : null,
        })),
      });
      await prisma.allocationLine.createMany({
        data: batch.flatMap((row) =>
          row.lines.map((line, index) => ({
            transactionId: row.id,
            userId,
            targetAccountId: line.targetAccountId,
            amount: line.amount,
            lineNo: index + 1,
            note: line.note,
          }))
        ),
      });
    }

    const [transactions, lines, voided, favorites] = await Promise.all([
      prisma.transaction.count({ where: { userId } }),
      prisma.allocationLine.count({ where: { userId } }),
      prisma.transaction.count({ where: { userId, voidedAt: { not: null } } }),
      prisma.transaction.count({ where: { userId, isFavorite: true } }),
    ]);
    console.log(
      `Performance ledger ready in ${name}: ${PERF_EMAIL}, ${accounts.length} accounts, ${transactions} transactions ` +
        `(${voided} voided, ${favorites} favorites), ${lines} allocation lines, ${openingDate} to ${today}.`
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
