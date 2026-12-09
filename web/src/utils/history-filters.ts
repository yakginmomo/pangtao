import { formatCalendarDate } from './date';
import { parseThbToSatang } from './money';

/**
 * F-14 history filters (f-14 §2.2). The applied filters live in the page URL under the API
 * parameter names, so reload, Back and a shared link keep them; amounts are integer satang there.
 */
export const FILTER_KEYS = ['from', 'to', 'accountId', 'categoryId', 'q', 'minAmount', 'maxAmount', 'favorite'] as const;

export type FilterKey = (typeof FILTER_KEYS)[number];

/** Applied filters, as API query values (`favorite` is `'true'` when set). */
export type AppliedFilters = Partial<Record<FilterKey, string>>;

/** The filter panel's editable state; amounts are THB text as typed. */
export interface FilterDraft {
  from: string;
  to: string;
  accountId: string;
  categoryId: string;
  q: string;
  minAmount: string;
  maxAmount: string;
  favorite: boolean;
}

export type FilterErrorField = 'from' | 'to' | 'accountId' | 'categoryId' | 'q' | 'minAmount' | 'maxAmount';
export type FilterErrors = Partial<Record<FilterErrorField, string>>;

/** BR-04 / f-14 §1: the largest amount a filter accepts, in satang (100,000,000.00 THB). */
const MAX_FILTER_SATANG = 10_000_000_000;
const MAX_TEXT_LENGTH = 100;
const SATANG_DIGITS = /^\d+$/;
/** The THB shape `parseThbToSatang` accepts, so a too-large amount is told apart from a bad one. */
const THB_SHAPE = /^\d+(?:\.\d{1,2})?$/;

/** Reads the known filters from the URL, first value only, ignoring empty values. */
export function filtersFromSearchParams(params: URLSearchParams): AppliedFilters {
  const filters: AppliedFilters = {};
  for (const key of FILTER_KEYS) {
    const value = params.get(key);
    if (value !== null && value !== '') filters[key] = value;
  }
  return filters;
}

/** Filters as query parameters, in a fixed order so equal filters give an equal URL. */
export function filtersToSearchParams(filters: AppliedFilters): URLSearchParams {
  const params = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const value = filters[key];
    if (value !== undefined && value !== '') params.set(key, value);
  }
  return params;
}

/** `100000` (satang) → `1000.00`, for an amount input; anything else is shown as it is. */
export function satangToThbInput(satang: string): string {
  if (!SATANG_DIGITS.test(satang)) return satang;
  const value = BigInt(satang);
  return `${(value / 100n).toString()}.${(value % 100n).toString().padStart(2, '0')}`;
}

export function draftFromFilters(filters: AppliedFilters): FilterDraft {
  return {
    from: filters.from ?? '',
    to: filters.to ?? '',
    accountId: filters.accountId ?? '',
    categoryId: filters.categoryId ?? '',
    q: filters.q ?? '',
    minAmount: filters.minAmount !== undefined ? satangToThbInput(filters.minAmount) : '',
    maxAmount: filters.maxAmount !== undefined ? satangToThbInput(filters.maxAmount) : '',
    favorite: filters.favorite === 'true',
  };
}

function amountError(input: string): string | undefined {
  if (input.trim() === '') return undefined;
  if (!THB_SHAPE.test(input.trim().replace(/,/g, ''))) return 'Enter an amount with at most 2 decimal places.';
  // parseThbToSatang returns null past the safe-integer range, which is also above the maximum.
  const satang = parseThbToSatang(input);
  if (satang === null || satang > MAX_FILTER_SATANG) return 'Amount must be at most 100,000,000.00 THB.';
  return undefined;
}

/** f-14 §2.2 inline validation, run before any request; Apply stays disabled while any is set. */
export function validateDraft(draft: FilterDraft): FilterErrors {
  const errors: FilterErrors = {};
  // YYYY-MM-DD strings from date inputs compare in calendar order.
  if (draft.from && draft.to && draft.from > draft.to) {
    errors.from = 'From must not be after To.';
  }
  if (draft.q.trim().length > MAX_TEXT_LENGTH) {
    errors.q = `Text must be at most ${MAX_TEXT_LENGTH} characters.`;
  }
  const minError = amountError(draft.minAmount);
  const maxError = amountError(draft.maxAmount);
  if (minError) errors.minAmount = minError;
  if (maxError) errors.maxAmount = maxError;
  if (!minError && !maxError && draft.minAmount.trim() && draft.maxAmount.trim()) {
    const min = parseThbToSatang(draft.minAmount);
    const max = parseThbToSatang(draft.maxAmount);
    if (min !== null && max !== null && min > max) {
      errors.minAmount = 'Minimum must not be above maximum.';
    }
  }
  return errors;
}

/** A valid draft as applied filters (call only when `validateDraft` returned no errors). */
export function draftToFilters(draft: FilterDraft): AppliedFilters {
  const filters: AppliedFilters = {};
  if (draft.from) filters.from = draft.from;
  if (draft.to) filters.to = draft.to;
  if (draft.accountId) filters.accountId = draft.accountId;
  if (draft.categoryId) filters.categoryId = draft.categoryId;
  const q = draft.q.trim();
  if (q) filters.q = q;
  const min = draft.minAmount.trim() ? parseThbToSatang(draft.minAmount) : null;
  const max = draft.maxAmount.trim() ? parseThbToSatang(draft.maxAmount) : null;
  if (min !== null) filters.minAmount = String(min);
  if (max !== null) filters.maxAmount = String(max);
  if (draft.favorite) filters.favorite = 'true';
  return filters;
}

export interface FilterChip {
  label: string;
  /** The filters the chip removes (a range removes both ends). */
  keys: FilterKey[];
}

/**
 * A satang value from the URL as THB text (`100000` → `1,000.00 ฿`). It uses BigInt because the
 * URL can hold any number of digits, past the safe-integer range `formatSatang` requires.
 */
function formatSatangParam(satang: string, withSymbol: boolean): string {
  if (!SATANG_DIGITS.test(satang)) return satang;
  const value = BigInt(satang);
  const baht = (value / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const text = `${baht}.${(value % 100n).toString().padStart(2, '0')}`;
  return withSymbol ? `${text} ฿` : text;
}

/** One chip per active filter, named in text (f-14 §2.2), in panel order. */
export function filterChips(filters: AppliedFilters, accountNames: ReadonlyMap<string, string>): FilterChip[] {
  const chips: FilterChip[] = [];
  const accountName = (id: string) => accountNames.get(id) ?? 'Unknown account';

  if (filters.from && filters.to) {
    chips.push({ label: `Date: ${formatCalendarDate(filters.from)} – ${formatCalendarDate(filters.to)}`, keys: ['from', 'to'] });
  } else if (filters.from) {
    chips.push({ label: `Date: from ${formatCalendarDate(filters.from)}`, keys: ['from'] });
  } else if (filters.to) {
    chips.push({ label: `Date: until ${formatCalendarDate(filters.to)}`, keys: ['to'] });
  }
  if (filters.accountId) chips.push({ label: `Account: ${accountName(filters.accountId)}`, keys: ['accountId'] });
  if (filters.categoryId) chips.push({ label: `Category: ${accountName(filters.categoryId)}`, keys: ['categoryId'] });
  if (filters.q) chips.push({ label: `Text: "${filters.q}"`, keys: ['q'] });
  if (filters.minAmount && filters.maxAmount) {
    chips.push({
      label: `Amount: ${formatSatangParam(filters.minAmount, false)}–${formatSatangParam(filters.maxAmount, true)}`,
      keys: ['minAmount', 'maxAmount'],
    });
  } else if (filters.minAmount) {
    chips.push({ label: `Amount: from ${formatSatangParam(filters.minAmount, true)}`, keys: ['minAmount'] });
  } else if (filters.maxAmount) {
    chips.push({ label: `Amount: up to ${formatSatangParam(filters.maxAmount, true)}`, keys: ['maxAmount'] });
  }
  // Every value sent to the API gets a chip; an invalid one is then named by the server's 400.
  if (filters.favorite === 'true') chips.push({ label: 'Favorites only', keys: ['favorite'] });
  else if (filters.favorite === 'false') chips.push({ label: 'Not favorites', keys: ['favorite'] });
  else if (filters.favorite) chips.push({ label: `Favorite: ${filters.favorite}`, keys: ['favorite'] });
  return chips;
}

/** Removes the given filters, leaving the rest. */
export function withoutFilters(filters: AppliedFilters, keys: readonly FilterKey[]): AppliedFilters {
  const next = { ...filters };
  for (const key of keys) delete next[key];
  return next;
}
