/** f-08 §2.1: aggregated totals for a date range, all integer satang. */
export interface Summary {
  /** YYYY-MM-DD */
  from: string;
  /** YYYY-MM-DD */
  to: string;
  income: number;
  expense: number;
  /** Exactly income − expense. */
  net: number;
}

/** f-16 §2.1 category item: integer satang and integer basis points (0–10,000). */
export interface CategorySpending {
  accountId: string;
  name: string;
  isArchived: boolean;
  amount: number;
  shareBasisPoints: number;
}

/** f-16 §2.1: spending per Expense account; `total` equals the F-08 expense for the range. */
export interface CategorySummary {
  from: string;
  to: string;
  total: number;
  items: CategorySpending[];
}

export interface MonthTotals {
  /** 1–12 */
  month: number;
  income: number;
  expense: number;
  net: number;
}

/** f-16 §2.1: twelve months of income, expense and net, plus the year totals. */
export interface MonthlyReport {
  year: number;
  months: MonthTotals[];
  totals: { income: number; expense: number; net: number };
}
