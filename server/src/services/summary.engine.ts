/**
 * F-08 summary engine (pure): totals from ledger lines that target Income or Expense
 * accounts only (BR-08, BR-09). No database, no I/O. Money is integer satang as
 * `bigint` throughout (NFR-03).
 *
 * Opening balances carry no allocation lines, so they never contribute. Transfers,
 * borrowing, lending and loan repayments target Cash or Loan accounts, so filtering by
 * the target account type excludes them by construction. Voided transactions are ignored
 * (BR-12). The production path is the SQL aggregation in summary.service.ts; the extra
 * API test "the pure engine and the SQL aggregation agree..." runs both over one ledger.
 */
import type { LedgerAccount, LedgerTransaction } from './balance.engine.js';

export interface IncomeExpenseTotals {
  income: bigint;
  expense: bigint;
  net: bigint;
}

export function computeIncomeExpense(
  accounts: readonly LedgerAccount[],
  transactions: readonly LedgerTransaction[]
): IncomeExpenseTotals {
  const typeOf = new Map(accounts.map((account) => [account.id, account.type]));
  let income = 0n;
  let expense = 0n;

  for (const txn of transactions) {
    if (txn.voidedAt !== null) continue;

    for (const line of txn.lines) {
      const targetType = typeOf.get(line.targetAccountId);
      if (targetType === 'INCOME') income += line.amount;
      else if (targetType === 'EXPENSE') expense += line.amount;
    }
  }

  return { income, expense, net: income - expense };
}

/** Basis points in a whole (100.00%). */
export const FULL_SHARE_BASIS_POINTS = 10_000n;

/**
 * F-16 (Q-12, S3-D7): each amount's share of their total in integer basis points, by the
 * largest-remainder method, all in BigInt. Each item first gets
 * `floor(amount × 10000 / total)`. The points left over (fewer than the number of items) go one
 * each to the items with the largest remainder `amount × 10000 mod total`, ties going to the
 * earlier item, so the caller's order (amount desc, name, id) settles them. A non-empty result
 * sums to exactly 10,000; an empty input gives `[]`.
 */
export function computeShares(amounts: readonly bigint[]): bigint[] {
  const total = amounts.reduce((sum, amount) => sum + amount, 0n);
  if (amounts.length === 0 || total <= 0n) return amounts.map(() => 0n);

  const shares = amounts.map((amount) => (amount * FULL_SHARE_BASIS_POINTS) / total);
  const remainders = amounts.map((amount) => (amount * FULL_SHARE_BASIS_POINTS) % total);
  let leftover = FULL_SHARE_BASIS_POINTS - shares.reduce((sum, share) => sum + share, 0n);

  const byRemainder = amounts
    .map((_, index) => index)
    .sort((a, b) => (remainders[a] === remainders[b] ? a - b : remainders[b] > remainders[a] ? 1 : -1));
  for (const index of byRemainder) {
    if (leftover === 0n) break;
    shares[index] += 1n;
    leftover -= 1n;
  }
  return shares;
}

/**
 * F-16 (FR-23) pure counterpart of the category SQL: spending per Expense account, counting the
 * lines of non-voided transactions only (BR-08, BR-12), as `computeIncomeExpense` does. Accounts
 * with no spending are absent. The API test of AC-16.7 runs both over one ledger.
 */
export function computeExpenseByAccount(
  accounts: readonly LedgerAccount[],
  transactions: readonly LedgerTransaction[]
): Map<string, bigint> {
  const expenseAccounts = new Set(accounts.filter((account) => account.type === 'EXPENSE').map((account) => account.id));
  const byAccount = new Map<string, bigint>();
  for (const txn of transactions) {
    if (txn.voidedAt !== null) continue;
    for (const line of txn.lines) {
      if (!expenseAccounts.has(line.targetAccountId)) continue;
      byAccount.set(line.targetAccountId, (byAccount.get(line.targetAccountId) ?? 0n) + line.amount);
    }
  }
  return byAccount;
}
