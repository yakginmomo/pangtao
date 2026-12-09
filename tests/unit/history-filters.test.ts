import { describe, it, expect } from 'vitest';
import { draftFromFilters, filterChips, validateDraft } from '../../web/src/utils/history-filters';

const NO_ACCOUNTS = new Map<string, string>();

describe('F-14 filter panel helpers (unit, PR #86 review)', () => {
  it('TEST-14.9 (AC-14.9) U: an oversized URL amount is formatted with BigInt instead of throwing', () => {
    // 20 digits: not a safe integer, so Number-based formatting would throw and blank the page.
    const chips = () => filterChips({ minAmount: '99999999999999999999' }, NO_ACCOUNTS);
    expect(chips).not.toThrow();
    expect(chips().map((chip) => chip.label)).toEqual(['Amount: from 999,999,999,999,999,999.99 ฿']);

    const range = filterChips({ minAmount: '100000', maxAmount: '12345678901234567890' }, NO_ACCOUNTS);
    expect(range.map((chip) => chip.label)).toEqual(['Amount: 1,000.00–123,456,789,012,345,678.90 ฿']);
  });

  it('TEST-14.9 (AC-14.9) U: an oversized amount is reported as above the maximum, not as a bad format', () => {
    const draft = draftFromFilters({ minAmount: '99999999999999999999' });
    expect(draft.minAmount).toBe('999999999999999999.99');
    expect(validateDraft(draft).minAmount).toBe('Amount must be at most 100,000,000.00 THB.');
  });

  it('TEST-14.9 (AC-14.9) U: every favorite value sent to the API has a chip, so the page counts it as filtered', () => {
    expect(filterChips({ favorite: 'true' }, NO_ACCOUNTS).map((chip) => chip.label)).toEqual(['Favorites only']);
    expect(filterChips({ favorite: 'false' }, NO_ACCOUNTS).map((chip) => chip.label)).toEqual(['Not favorites']);
  });
});
