import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { AppShell } from '../components/AppShell';
import { ErrorBanner } from '../components/ErrorBanner';
import { Icon } from '../components/Icon';
import { TransactionHistoryRow } from '../components/TransactionHistoryRow';
import { HistoryFilterPanel } from '../components/HistoryFilterPanel';
import { useAuth } from '../context/AuthContext';
import { fetchTransactions, transactionsQueryKey } from '../api/transactions.api';
import { accountsQueryKey, fetchAccounts } from '../api/accounts.api';
import { errorCode, errorMessage } from '../api/http';
import type { ApiErrorResponse } from '../types/auth.types';
import {
  AppliedFilters,
  FilterErrorField,
  FilterErrors,
  FilterKey,
  filterChips,
  filtersFromSearchParams,
  filtersToSearchParams,
  withoutFilters,
} from '../utils/history-filters';
import { colors, font, radius, space } from '../styles/theme';

/** f-07 §1: default page size 50, server maximum 100. */
const PAGE_SIZES = [25, 50, 100] as const;
const DEFAULT_PAGE_SIZE = 50;

const cardStyle: React.CSSProperties = {
  borderRadius: radius.xl,
  padding: `${space[2]} ${space[5]}`,
};

const skeletonBar: React.CSSProperties = {
  display: 'block',
  height: '0.85rem',
  borderRadius: radius.full,
  backgroundColor: '#E8E2D6',
};

const pagerButton: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: space[1],
  padding: '0.35rem 0.8rem',
  borderRadius: radius.md,
  border: `1px solid ${colors.parchment}`,
  backgroundColor: colors.surfaceSolid,
  color: colors.cobalt,
  fontWeight: font.weight.medium,
  cursor: 'pointer',
};

const HistorySkeleton: React.FC = () => (
  <ul data-testid="history-skeleton" role="status" aria-label="Loading transactions" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
    {[0, 1, 2, 3].map((index) => (
      <li
        key={index}
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: space[2],
          padding: `${space[3]} 0`,
          borderTop: index === 0 ? 'none' : `1px solid ${colors.border}`,
        }}
      >
        <span style={{ ...skeletonBar, width: '30%' }} />
        <span style={{ ...skeletonBar, width: '55%', height: '1rem' }} />
      </li>
    ))}
  </ul>
);

const FILTER_ERROR_FIELDS: readonly FilterErrorField[] = ['from', 'to', 'accountId', 'categoryId', 'q', 'minAmount', 'maxAmount'];

/** Server validation details for filter parameters, keyed by the field they name (f-14 §2.2). */
function filterServerErrors(error: unknown): FilterErrors {
  const details = (error as Partial<ApiErrorResponse> | undefined)?.error?.details ?? [];
  const errors: FilterErrors = {};
  for (const detail of details) {
    const field = FILTER_ERROR_FIELDS.find((name) => name === detail.field);
    if (field) errors[field] ??= detail.issue;
  }
  return errors;
}

const NOT_FOUND_NOTICE = 'That account was not found';

export const TransactionHistoryPage: React.FC = () => {
  const { refetchUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [limit, setLimit] = useState<number>(DEFAULT_PAGE_SIZE);
  const [notice, setNotice] = useState<string | null>(null);
  // Page state, not history state, so the 404 notice does not come back on reload.
  const [filterNotice, setFilterNotice] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // f-14 §2.2: the applied filters are the URL; any change returns to the first page.
  const filters = useMemo(() => filtersFromSearchParams(searchParams), [searchParams]);
  const filterKey = filtersToSearchParams(filters).toString();
  const [paging, setPaging] = useState({ filterKey, offset: 0 });
  const offset = paging.filterKey === filterKey ? paging.offset : 0;
  const setOffset = (next: number) => setPaging({ filterKey, offset: next });

  const applyFilters = (next: AppliedFilters) => {
    setFilterNotice(null);
    setSearchParams(filtersToSearchParams(next));
  };
  const clearFilters = () => applyFilters({});

  const historyQuery = useQuery({
    queryKey: [...transactionsQueryKey, { limit, offset, filters: filterKey }],
    queryFn: () => fetchTransactions(limit, offset, { filters }),
    placeholderData: keepPreviousData,
  });

  const accountsQuery = useQuery({ queryKey: accountsQueryKey, queryFn: fetchAccounts });
  const accounts = useMemo(() => accountsQuery.data ?? [], [accountsQuery.data]);
  const accountNames = useMemo(() => new Map(accounts.map((account) => [account.id, account.name])), [accounts]);

  // An expired session re-checks the user, and the route guard then sends them to /login.
  const code = errorCode(historyQuery.error);
  const unauthenticated = code === 'UNAUTHENTICATED' || errorCode(accountsQuery.error) === 'UNAUTHENTICATED';
  useEffect(() => {
    if (unauthenticated) void refetchUser();
  }, [unauthenticated, refetchUser]);

  // f-14 §2.2: a filter account that is not the User's (for example a stale shared link) is 404.
  // Say so and clear that filter only: the one whose id is not in the User's accounts. Wait for
  // the accounts list; if it cannot be loaded, clear both account filters.
  const filterAccountNotFound = code === 'NOT_FOUND' && Boolean(filters.accountId || filters.categoryId);
  const staleFilterKeys = useMemo((): FilterKey[] | null => {
    if (!filterAccountNotFound || accountsQuery.isPending) return null;
    const setKeys = (['accountId', 'categoryId'] as const).filter((key) => filters[key] !== undefined);
    const unknown = setKeys.filter((key) => accountsQuery.isError || !accountNames.has(filters[key]!));
    return unknown.length > 0 ? unknown : setKeys;
  }, [filterAccountNotFound, accountsQuery.isPending, accountsQuery.isError, accountNames, filters]);
  // Adjust state when a value changes (react.dev "You might not need an effect"), not in the effect.
  const [handledStaleKeys, setHandledStaleKeys] = useState<FilterKey[] | null>(null);
  if (staleFilterKeys !== handledStaleKeys) {
    setHandledStaleKeys(staleFilterKeys);
    if (staleFilterKeys) setFilterNotice(NOT_FOUND_NOTICE);
  }
  useEffect(() => {
    if (!staleFilterKeys) return;
    setSearchParams(filtersToSearchParams(withoutFilters(filters, staleFilterKeys)), { replace: true });
  }, [staleFilterKeys, filters, setSearchParams]);
  const accountsUnavailable =
    accountsQuery.isError && !accountsQuery.isFetching && errorCode(accountsQuery.error) !== 'UNAUTHENTICATED';

  const filterValidationError = code === 'VALIDATION_ERROR';
  const serverErrors = useMemo(
    () => (filterValidationError ? filterServerErrors(historyQuery.error) : {}),
    [filterValidationError, historyQuery.error]
  );

  const chips = filterChips(filters, accountNames);
  const filtered = chips.length > 0;
  const removeChip = (keys: FilterKey[]) => applyFilters(withoutFilters(filters, keys));

  const page = historyQuery.data;
  const showSkeleton = historyQuery.isPending || (historyQuery.isError && historyQuery.isFetching);
  const firstShown = page && page.items.length > 0 ? page.offset + 1 : 0;
  const lastShown = page ? page.offset + page.items.length : 0;

  return (
    <AppShell>
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: space[3], flexWrap: 'wrap', marginBottom: space[6] }}>
          <div>
            <h2 style={{ fontSize: font.size['2xl'], fontWeight: font.weight.semibold, color: colors.textPrimary, marginBottom: space[2] }}>
              Transaction history
            </h2>
            <p style={{ color: colors.textMuted, margin: 0 }}>Every recorded transaction, newest first.</p>
          </div>
          <Link
            to="/transactions/new"
            className="pt-btn-primary"
          >
            <Icon name="add" size={1.125} />
            Record transaction
          </Link>
        </div>

        <button
          type="button"
          className="pt-btn-secondary pt-filter-toggle"
          data-testid="filters-toggle"
          aria-expanded={filtersOpen}
          aria-controls="history-filters"
          onClick={() => setFiltersOpen((open) => !open)}
          style={{ marginBottom: space[3] }}
        >
          {chips.length > 0 ? `Filters (${chips.length})` : 'Filters'}
        </button>

        {accountsUnavailable && (
          <div data-testid="filter-accounts-error">
            <ErrorBanner
              message="Unable to load your accounts for the filters."
              onRetry={() => void accountsQuery.refetch()}
            />
          </div>
        )}

        <HistoryFilterPanel
          key={filterKey}
          filters={filters}
          accounts={accounts}
          serverErrors={serverErrors}
          open={filtersOpen}
          onApply={applyFilters}
          onClear={clearFilters}
        />

        {chips.length > 0 && (
          <ul aria-label="Active filters" className="pt-filter-chips">
            {chips.map((chip) => (
              <li key={chip.label} className="pt-filter-chip">
                <span data-testid="filter-chip">{chip.label}</span>
                <button type="button" aria-label={`Remove filter ${chip.label}`} onClick={() => removeChip(chip.keys)}>
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}

        {(notice ?? filterNotice) && (
          <div role="status" data-testid="history-notice" className="pt-error-banner">
            {notice ?? filterNotice}
          </div>
        )}

        {filtered && page && !historyQuery.isError && (
          <p data-testid="history-match-count" style={{ fontSize: font.size.sm, color: colors.textSecondary, margin: `0 0 ${space[2]}` }}>
            {page.total === 1 ? '1 transaction matches' : `${page.total} transactions match`}
          </p>
        )}

        {historyQuery.isError && !historyQuery.isFetching && !filterAccountNotFound && (
          <ErrorBanner
            message={errorMessage(historyQuery.error, 'Unable to load your transactions. Please try again.')}
            onRetry={() => void historyQuery.refetch()}
          />
        )}

        <section aria-label="Transactions" className="pt-card" style={cardStyle}>
          {showSkeleton ? (
            <HistorySkeleton />
          ) : historyQuery.isError ? null : page && page.total === 0 && filtered ? (
            <div data-testid="history-filtered-empty" style={{ padding: `${space[6]} 0`, textAlign: 'center' }}>
              <p style={{ fontSize: font.size.base, color: colors.textSecondary, margin: `0 0 ${space[3]}` }}>
                No transactions match these filters.
              </p>
              <button type="button" className="pt-btn-secondary" onClick={clearFilters}>
                Clear filters
              </button>
            </div>
          ) : page && page.total === 0 ? (
            <div data-testid="history-empty" style={{ padding: `${space[6]} 0`, textAlign: 'center' }}>
              <p style={{ fontSize: font.size.base, color: colors.textSecondary, margin: `0 0 ${space[3]}` }}>
                No transactions recorded yet.
              </p>
              <Link to="/transactions/new" style={{ color: colors.cobalt, fontWeight: font.weight.semibold }}>
                Record your first transaction
              </Link>
            </div>
          ) : page ? (
            <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {page.items.map((transaction, index) => (
                <TransactionHistoryRow
                  key={transaction.id}
                  transaction={transaction}
                  first={index === 0}
                  onNotice={setNotice}
                />
              ))}
            </ul>
          ) : null}
        </section>

        {page && page.total > 0 && !historyQuery.isError && (
          <nav
            aria-label="History pages"
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: space[3], flexWrap: 'wrap', marginTop: space[4] }}
          >
            <span data-testid="history-counter" style={{ fontSize: font.size.sm, color: colors.textSecondary }}>
              Showing {firstShown}–{lastShown} of {page.total}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: space[2], flexWrap: 'wrap' }}>
              <label style={{ fontSize: font.size.sm, color: colors.textSecondary, display: 'flex', alignItems: 'center', gap: space[1] }}>
                Per page
                <select
                  data-testid="history-page-size"
                  value={limit}
                  onChange={(event) => {
                    setLimit(Number(event.target.value));
                    setOffset(0);
                  }}
                  style={{ padding: '0.25rem', borderRadius: radius.sm, border: `1px solid ${colors.parchment}` }}
                >
                  {PAGE_SIZES.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </label>
              {/* Previous and Next stay together when the controls wrap on a phone (and split only if
                  they cannot fit side by side, e.g. before the icon font has loaded). */}
              <span style={{ display: 'flex', gap: space[2], flexWrap: 'wrap' }}>
                <button
                  type="button"
                  data-testid="history-prev"
                  disabled={offset === 0}
                  onClick={() => setOffset(Math.max(0, offset - limit))}
                  style={{ ...pagerButton, opacity: offset === 0 ? 0.5 : 1 }}
                >
                  <Icon name="chevron_left" size={1.125} />
                  Previous
                </button>
                <button
                  type="button"
                  data-testid="history-next"
                  disabled={lastShown >= page.total}
                  onClick={() => setOffset(offset + limit)}
                  style={{ ...pagerButton, opacity: lastShown >= page.total ? 0.5 : 1 }}
                >
                  Next
                  <Icon name="chevron_right" size={1.125} />
                </button>
              </span>
            </div>
          </nav>
        )}
      </div>
    </AppShell>
  );
};
