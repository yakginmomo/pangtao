import { describe, it, expect } from 'vitest';
import {
  computeExpenseByAccount,
  computeIncomeExpense,
  computeShares,
} from '../../server/src/services/summary.engine.js';
import { currentMonthRange, currentYear } from '../../server/src/utils/date.util.js';
import type { LedgerAccount, LedgerTransaction } from '../../server/src/services/balance.engine.js';

const sum = (values: readonly bigint[]) => values.reduce((total, value) => total + value, 0n);

describe('F-16 Category Summary and Monthly Report (unit)', () => {
  it('TEST-16.3 (AC-16.3) U: computeShares gives integer basis points by largest remainder that sum to 10,000', () => {
    expect(computeShares([70_000n, 50_000n])).toEqual([5833n, 4167n]);
    // Equal remainders: the extra point goes to the first item in order.
    expect(computeShares([100n, 100n, 100n])).toEqual([3334n, 3333n, 3333n]);
    expect(computeShares([1n, 1n, 1n, 1n, 1n, 1n, 1n])).toEqual([1429n, 1429n, 1429n, 1429n, 1428n, 1428n, 1428n]);
    expect(computeShares([9999n, 1n])).toEqual([9999n, 1n]);
    expect(computeShares([1n])).toEqual([10_000n]);
    expect(computeShares([])).toEqual([]);

    for (const amounts of [[70_000n, 50_000n], [100n, 100n, 100n], [3n, 3n, 3n, 1n], [10_000_000_000n, 1n, 7n]]) {
      expect(sum(computeShares(amounts)), amounts.join(',')).toBe(10_000n);
    }
  });

  it('TEST-16.5 (AC-16.5) U: the default month and year switch at Bangkok midnight', () => {
    // 2025-12-31 23:59:59 in Bangkok (UTC+7) is 16:59:59 UTC.
    const lastSecond = new Date('2025-12-31T16:59:59.000Z');
    const firstSecond = new Date('2025-12-31T17:00:00.000Z');
    expect(currentYear('Asia/Bangkok', lastSecond)).toBe(2025);
    expect(currentYear('Asia/Bangkok', firstSecond)).toBe(2026);
    expect(currentMonthRange('Asia/Bangkok', lastSecond)).toEqual({ from: '2025-12-01', to: '2025-12-31' });
    expect(currentMonthRange('Asia/Bangkok', firstSecond)).toEqual({ from: '2026-01-01', to: '2026-01-31' });

    // A month end inside the year: 31 January 23:59:59 and 1 February 00:00 in Bangkok.
    expect(currentMonthRange('Asia/Bangkok', new Date('2026-01-31T16:59:59.000Z')).from).toBe('2026-01-01');
    expect(currentMonthRange('Asia/Bangkok', new Date('2026-01-31T17:00:00.000Z'))).toEqual({
      from: '2026-02-01',
      to: '2026-02-28',
    });
  });

  it('TEST-16.7 (AC-16.7) U: expense per account counts only Expense lines of non-voided transactions and sums to the F-08 expense', () => {
    const accounts: LedgerAccount[] = [
      { id: 'bank', type: 'CASH' },
      { id: 'wallet', type: 'CASH' },
      { id: 'card', type: 'LOAN_TAKEN' },
      { id: 'salary', type: 'INCOME' },
      { id: 'dining', type: 'EXPENSE' },
      { id: 'groceries', type: 'EXPENSE' },
      { id: 'telecom', type: 'EXPENSE' },
    ];
    const transactions: LedgerTransaction[] = [
      { kind: 'OPENING_BALANCE', accountId: 'bank', totalAmount: 5_000_000n, voidedAt: null, lines: [] },
      { kind: 'RECEIPT', accountId: 'bank', totalAmount: 3_000_000n, voidedAt: null, lines: [{ targetAccountId: 'salary', amount: 3_000_000n }] },
      {
        kind: 'PAYMENT',
        accountId: 'card',
        totalAmount: 140_000n,
        voidedAt: null,
        lines: [
          { targetAccountId: 'dining', amount: 90_000n },
          { targetAccountId: 'groceries', amount: 50_000n },
        ],
      },
      { kind: 'PAYMENT', accountId: 'bank', totalAmount: 80_000n, voidedAt: new Date(), lines: [{ targetAccountId: 'card', amount: 80_000n }] },
      { kind: 'PAYMENT', accountId: 'bank', totalAmount: 5_000n, voidedAt: null, lines: [{ targetAccountId: 'wallet', amount: 5_000n }] },
      { kind: 'PAYMENT', accountId: 'bank', totalAmount: 9_000n, voidedAt: new Date(), lines: [{ targetAccountId: 'telecom', amount: 9_000n }] },
      { kind: 'PAYMENT', accountId: 'wallet', totalAmount: 15_000n, voidedAt: null, lines: [{ targetAccountId: 'dining', amount: 15_000n }] },
    ];

    const byAccount = computeExpenseByAccount(accounts, transactions);
    expect(Object.fromEntries(byAccount)).toEqual({ dining: 105_000n, groceries: 50_000n });
    expect(sum([...byAccount.values()])).toBe(computeIncomeExpense(accounts, transactions).expense);
  });
});
