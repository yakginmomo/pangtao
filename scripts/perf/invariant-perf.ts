/**
 * F-18 §1 Regression, NFR-03 (AC-18.6): the accounting invariant over the performance ledger.
 *
 *   npm run perf:invariant
 *
 * Two independent paths must agree to the satang:
 *  1. every account balance from the production SQL query (`listAccountBalances`, what GET /accounts
 *     serves) equals the pure balance engine run over the raw rows (`computeBalances`);
 *  2. net worth equals signed openings plus income minus expense (`accountingInvariant`, AC-03.4).
 * Exits 1 on any difference.
 */
import { databaseName, PERF_EMAIL, usePerfDatabase } from './perf-db.js';

async function main(): Promise<void> {
  const name = databaseName(usePerfDatabase());
  const { prisma } = await import('../../server/src/prisma.js');
  const { accountService } = await import('../../server/src/services/account.service.js');
  const { accountingInvariant, computeBalances } = await import('../../server/src/services/balance.engine.js');

  try {
    const user = await prisma.user.findUnique({ where: { email: PERF_EMAIL }, select: { id: true } });
    if (!user) throw new Error(`No ${PERF_EMAIL} in ${name}. Run npm run perf:seed first.`);

    const sqlAccounts = await accountService.listAccountBalances(user.id);
    const ledgerAccounts = await prisma.account.findMany({ where: { userId: user.id }, select: { id: true, type: true } });
    // Lines are read on their own and grouped here: a nested `lines` select over 10,000
    // transactions becomes one IN list that exceeds Postgres's stack depth.
    const rows = await prisma.transaction.findMany({
      where: { userId: user.id },
      select: { id: true, kind: true, accountId: true, totalAmount: true, voidedAt: true },
    });
    const allLines = await prisma.allocationLine.findMany({
      where: { userId: user.id },
      select: { transactionId: true, targetAccountId: true, amount: true },
    });
    const linesByTransaction = new Map<string, Array<{ targetAccountId: string; amount: bigint }>>();
    for (const line of allLines) {
      const list = linesByTransaction.get(line.transactionId) ?? [];
      list.push({ targetAccountId: line.targetAccountId, amount: line.amount });
      linesByTransaction.set(line.transactionId, list);
    }
    const transactions = rows.map((row) => ({ ...row, lines: linesByTransaction.get(row.id) ?? [] }));
    const engine = computeBalances(ledgerAccounts, transactions);

    let mismatches = 0;
    for (const account of sqlAccounts) {
      const expected = engine.get(account.id) ?? 0n;
      if (expected !== account.balance) {
        mismatches++;
        console.error(`Balance mismatch on ${account.name}: SQL ${account.balance}, engine ${expected} satang`);
      }
    }

    const { netWorth, expected } = accountingInvariant(
      sqlAccounts.map((account) => ({
        type: account.type,
        balance: account.balance,
        openingAmount: account.opening?.totalAmount ?? 0n,
      }))
    );
    const difference = netWorth - expected;

    console.log(`NFR-03 invariant over the performance ledger (${name}, ${PERF_EMAIL})`);
    console.log(`- Transactions: ${transactions.length}; accounts: ${sqlAccounts.length}`);
    console.log(`- SQL balance = engine balance on ${sqlAccounts.length - mismatches} of ${sqlAccounts.length} accounts`);
    console.log(`- Net worth ${netWorth} satang; openings + income - expense ${expected} satang; difference ${difference} satang`);

    if (mismatches > 0 || difference !== 0n) process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
