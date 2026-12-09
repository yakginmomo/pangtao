import { Prisma } from '@prisma/client';
import { prisma } from '../prisma.js';
import { currentMonthRange, currentYear } from '../utils/date.util.js';
import { satangToJson } from '../utils/money.util.js';
import { AppError } from '../middleware/error.middleware.js';
import { computeShares } from './summary.engine.js';
import type { CategoriesQueryDto, MonthlyQueryDto, SummaryQueryDto } from '../schemas/summary.schema.js';

export interface SummaryView {
  from: string;
  to: string;
  /** Integer satang. */
  income: number;
  /** Integer satang. */
  expense: number;
  /** Integer satang; exactly income − expense. */
  net: number;
}

/** f-16 §2.1 category item; `shareBasisPoints` is 0–10,000 and the items' shares sum to 10,000. */
export interface CategorySpendingView {
  accountId: string;
  name: string;
  isArchived: boolean;
  /** Integer satang. */
  amount: number;
  shareBasisPoints: number;
}

export interface CategorySummaryView {
  from: string;
  to: string;
  /** Integer satang; equals F-08's `expense` for the same range. */
  total: number;
  items: CategorySpendingView[];
}

export interface MonthTotalsView {
  /** 1–12 */
  month: number;
  income: number;
  expense: number;
  net: number;
}

export interface MonthlyReportView {
  year: number;
  months: MonthTotalsView[];
  totals: { income: number; expense: number; net: number };
}

interface TotalsRow {
  income: bigint;
  expense: bigint;
}

/**
 * The counted lines (AC-08.1–AC-08.4), shared by F-08 and F-16 (S3-D4): the caller's
 * allocation lines of non-voided transactions dated within the inclusive range, joined to
 * their target account, with the `user_id` filter on every table (BR-01, BR-12). Callers pick
 * Income or Expense targets (BR-08, BR-09). Opening balances have no lines, and Cash and Loan
 * targets are never Income or Expense, so transfers and loans are excluded by construction.
 * The text ends in a WHERE clause, so a caller may append `AND …`.
 *
 * The scan starts from `transactions` so it can use the existing `(user_id, txn_date)` index;
 * `allocation_lines` has no user_id index, but its `(transaction_id, line_no)` unique index
 * serves the join.
 */
function countedLines(userId: string, from: string, to: string): Prisma.Sql {
  return Prisma.sql`
    FROM transactions t
    JOIN allocation_lines l ON l.transaction_id = t.id AND l.user_id = t.user_id
    JOIN accounts a ON a.id = l.target_account_id AND a.user_id = t.user_id
    WHERE t.user_id = ${userId}::uuid
      AND t.voided_at IS NULL
      AND t.txn_date >= ${from}::date
      AND t.txn_date <= ${to}::date`;
}

/** Income and expense sums over `countedLines`; SUM is cast to BIGINT, else Postgres returns NUMERIC. */
const INCOME_EXPENSE_COLUMNS = Prisma.sql`
  COALESCE(SUM(CASE WHEN a.type = 'INCOME' THEN l.amount ELSE 0 END), 0)::bigint AS income,
  COALESCE(SUM(CASE WHEN a.type = 'EXPENSE' THEN l.amount ELSE 0 END), 0)::bigint AS expense`;

/** Production summary query (F-08): one SQL aggregation over the counted lines. */
function totalsQuery(userId: string, from: string, to: string) {
  return Prisma.sql`SELECT ${INCOME_EXPENSE_COLUMNS} ${countedLines(userId, from, to)}`;
}

/** F-16 §1 (FR-23, Q-11): spending per Expense account, largest first, then name, then id. */
function categoriesQuery(userId: string, from: string, to: string) {
  return Prisma.sql`
    SELECT a.id AS "accountId", a.name, a.is_archived AS "isArchived", SUM(l.amount)::bigint AS amount
    ${countedLines(userId, from, to)}
      AND a.type = 'EXPENSE'
    GROUP BY a.id, a.name, a.is_archived
    ORDER BY amount DESC, a.name ASC, a.id ASC`;
}

/** F-16 §1 (FR-24): income and expense per month of `year`, by the month of `txn_date` (A-03). */
function monthlyQuery(userId: string, year: number) {
  const month = Prisma.sql`date_trunc('month', t.txn_date)`;
  return Prisma.sql`
    SELECT EXTRACT(MONTH FROM ${month})::int AS month, ${INCOME_EXPENSE_COLUMNS}
    ${countedLines(userId, `${year}-01-01`, `${year}-12-31`)}
    GROUP BY ${month}`;
}

/**
 * f-08 §2.1 / f-16 §1: fill an omitted bound from the current Bangkok month (AC-08.8), then
 * reject `from` later than `to` on `from`.
 */
function resolveRange(query: SummaryQueryDto): { from: string; to: string } {
  const month = currentMonthRange();
  const from = query.from ?? month.from;
  const to = query.to ?? month.to;
  if (from > to) {
    throw new AppError(400, 'VALIDATION_ERROR', 'from must not be later than to', [
      { field: 'from', issue: 'from must not be later than to' },
    ]);
  }
  return { from, to };
}

export class SummaryService {
  /** AC-08.1, AC-08.9: the caller's own totals only (BR-01), defaulting to this month (AC-08.8). */
  async getIncomeExpense(userId: string, query: SummaryQueryDto = {}): Promise<SummaryView> {
    const { from, to } = resolveRange(query);
    const rows = await prisma.$queryRaw<TotalsRow[]>(totalsQuery(userId, from, to));
    const row = rows[0] ?? { income: 0n, expense: 0n };

    return {
      from,
      to,
      income: satangToJson(row.income),
      expense: satangToJson(row.expense),
      net: satangToJson(row.income - row.expense),
    };
  }

  /**
   * AC-16.1–AC-16.3 (FR-23): the caller's spending per Expense account in the range (default:
   * this Bangkok month), with integer basis-point shares by largest remainder (Q-12, S3-D7).
   * `total` is the sum of the items, so it equals F-08's `expense` for the same range.
   */
  async getCategories(userId: string, query: CategoriesQueryDto = {}): Promise<CategorySummaryView> {
    const { from, to } = resolveRange(query);
    const rows = await prisma.$queryRaw<Array<{ accountId: string; name: string; isArchived: boolean; amount: bigint }>>(
      categoriesQuery(userId, from, to)
    );
    const shares = computeShares(rows.map((row) => row.amount));
    const total = rows.reduce((sum, row) => sum + row.amount, 0n);
    return {
      from,
      to,
      total: satangToJson(total),
      items: rows.map((row, index) => ({
        accountId: row.accountId,
        name: row.name,
        isArchived: row.isArchived,
        amount: satangToJson(row.amount),
        // Basis points, 0–10,000: not money.
        shareBasisPoints: Number(shares[index]),
      })),
    };
  }

  /**
   * AC-16.4 (FR-24): twelve months of income, expense and net for `year` (default: this Bangkok
   * year), months without activity as zeros, and the year totals as the exact sum of the months.
   */
  async getMonthly(userId: string, query: MonthlyQueryDto = {}): Promise<MonthlyReportView> {
    const year = query.year ?? currentYear();
    const rows = await prisma.$queryRaw<Array<{ month: number } & TotalsRow>>(monthlyQuery(userId, year));
    const byMonth = new Map(rows.map((row) => [row.month, row]));

    let income = 0n;
    let expense = 0n;
    const months = Array.from({ length: 12 }, (_, index) => {
      const row = byMonth.get(index + 1) ?? { income: 0n, expense: 0n };
      income += row.income;
      expense += row.expense;
      return {
        month: index + 1,
        income: satangToJson(row.income),
        expense: satangToJson(row.expense),
        net: satangToJson(row.income - row.expense),
      };
    });

    return {
      year,
      months,
      totals: { income: satangToJson(income), expense: satangToJson(expense), net: satangToJson(income - expense) },
    };
  }
}

export const summaryService = new SummaryService();
