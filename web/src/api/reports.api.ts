import { handleResponse } from './http';
import type { CategorySummary, MonthlyReport } from '../types/summary.types';

/** Prefix of every report query key, invalidated with the summary by every ledger write (f-16 §2.2). */
export const reportsQueryKey = ['reports'] as const;

/** GET /api/v1/summary/categories?from&to — spending per Expense account (f-16 §2.1). */
export async function fetchCategorySummary(from: string, to: string): Promise<CategorySummary> {
  const params = new URLSearchParams({ from, to });
  const res = await fetch(`/api/v1/summary/categories?${params.toString()}`, { credentials: 'include' });
  return handleResponse<CategorySummary>(res);
}

/** GET /api/v1/summary/monthly?year — twelve months of income, expense and net (f-16 §2.1). */
export async function fetchMonthlyReport(year: number): Promise<MonthlyReport> {
  const params = new URLSearchParams({ year: String(year) });
  const res = await fetch(`/api/v1/summary/monthly?${params.toString()}`, { credentials: 'include' });
  return handleResponse<MonthlyReport>(res);
}
