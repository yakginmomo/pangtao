import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AppShell } from '../components/AppShell';
import { ErrorBanner } from '../components/ErrorBanner';
import { useAuth } from '../context/AuthContext';
import { fetchCategorySummary, fetchMonthlyReport, reportsQueryKey } from '../api/reports.api';
import { errorCode, errorMessage, validationIssues } from '../api/http';
import { formatBasisPoints, formatSatang } from '../utils/money';
import { bangkokToday, formatCalendarDate, monthRange } from '../utils/date';
import { colors, font, radius, space } from '../styles/theme';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** Server validation `details[].field` names each section maps onto its inputs (S3-04). */
const RANGE_FIELDS = ['from', 'to'] as const;
const YEAR_FIELDS = ['year'] as const;
/** f-16 §1: the monthly report accepts years 2000 to 2100. */
const MIN_YEAR = 2000;
const MAX_YEAR = 2100;
const NEGATIVE_COLOR = '#8B2525';
const BAR_COLOR = '#A34A1F';

const cardStyle: React.CSSProperties = {
  borderRadius: radius.xl,
  padding: space[5],
  minWidth: 0,
  marginBottom: space[5],
};

const sectionHeading: React.CSSProperties = {
  fontSize: font.size.lg,
  fontWeight: font.weight.semibold,
  color: colors.textPrimary,
  margin: `0 0 ${space[3]}`,
};

const errorText: React.CSSProperties = {
  margin: `${space[2]} 0 0`,
  fontSize: font.size.sm,
  fontWeight: font.weight.medium,
  color: NEGATIVE_COLOR,
};

const skeletonBar: React.CSSProperties = {
  display: 'block',
  height: '0.85rem',
  borderRadius: radius.full,
  backgroundColor: '#E8E2D6',
};

const ReportSkeleton: React.FC<{ label: string }> = ({ label }) => (
  <div role="status" aria-label={label} style={{ display: 'flex', flexDirection: 'column', gap: space[3], padding: `${space[3]} 0` }}>
    {['70%', '55%', '62%'].map((width) => (
      <span key={width} style={{ ...skeletonBar, width }} />
    ))}
  </div>
);

/** `-40000` → `-400.00 ฿ deficit`: a negative net carries a minus sign and a word, not colour alone. */
function formatNet(net: number): string {
  return net < 0 ? `${formatSatang(net)} deficit` : formatSatang(net);
}

function parseYear(text: string): number | null {
  if (!/^\d{4}$/.test(text)) return null;
  const year = Number(text);
  return year >= MIN_YEAR && year <= MAX_YEAR ? year : null;
}

/** FR-23: spending per Expense account for a date range, with text percentages and bars. */
const CategorySection: React.FC = () => {
  const { refetchUser } = useAuth();
  const [range, setRange] = useState(() => monthRange());
  const complete = range.from !== '' && range.to !== '';
  const rangeError = !complete
    ? 'Choose both a start and an end date.'
    : range.from > range.to
      ? 'The start date must be on or before the end date.'
      : null;
  const valid = rangeError === null;

  const query = useQuery({
    queryKey: [...reportsQueryKey, 'categories', range.from, range.to],
    queryFn: () => fetchCategorySummary(range.from, range.to),
    enabled: valid,
  });
  const unauthenticated = errorCode(query.error) === 'UNAUTHENTICATED';
  // An expired session re-checks the user, and the route guard then sends them to /login.
  useEffect(() => {
    if (unauthenticated) void refetchUser();
  }, [unauthenticated, refetchUser]);

  // S3-04 (NFR-08): a server VALIDATION_ERROR on the range is shown on the range, not as a Retry banner.
  const serverIssues = valid && !query.isFetching ? validationIssues(query.error, RANGE_FIELDS) : {};
  const shownRangeError = rangeError ?? serverIssues.from ?? serverIssues.to ?? null;

  const report = query.data;
  const showSkeleton = valid && (query.isPending || (query.isError && query.isFetching));

  return (
    <section aria-labelledby="reports-categories-heading" className="pt-card" style={cardStyle}>
      <h3 id="reports-categories-heading" style={sectionHeading}>
        Spending by category
      </h3>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: space[3] }}>
        <label style={{ flex: '1 1 10rem', maxWidth: '16rem', minWidth: 0, fontSize: font.size.sm, color: colors.textSecondary }}>
          From
          <input
            type="date"
            data-testid="reports-from"
            aria-invalid={serverIssues.from !== undefined}
            aria-describedby={shownRangeError ? 'reports-range-error' : undefined}
            value={range.from}
            onChange={(event) => setRange((current) => ({ ...current, from: event.target.value }))}
            className={`pt-glass-input${serverIssues.from !== undefined ? ' pt-glass-input--error' : ''}`}
            style={{ marginTop: space[1] }}
          />
        </label>
        <label style={{ flex: '1 1 10rem', maxWidth: '16rem', minWidth: 0, fontSize: font.size.sm, color: colors.textSecondary }}>
          To
          <input
            type="date"
            data-testid="reports-to"
            aria-invalid={serverIssues.to !== undefined}
            aria-describedby={shownRangeError ? 'reports-range-error' : undefined}
            value={range.to}
            onChange={(event) => setRange((current) => ({ ...current, to: event.target.value }))}
            className={`pt-glass-input${serverIssues.to !== undefined ? ' pt-glass-input--error' : ''}`}
            style={{ marginTop: space[1] }}
          />
        </label>
      </div>
      {shownRangeError ? (
        <p id="reports-range-error" data-testid="reports-range-error" role="status" style={errorText}>
          {shownRangeError}
        </p>
      ) : (
        <p style={{ margin: `${space[2]} 0 0`, fontSize: font.size.sm, color: colors.textMuted }}>
          {formatCalendarDate(range.from)} – {formatCalendarDate(range.to)}
        </p>
      )}

      {valid && query.isError && !query.isFetching && !unauthenticated && shownRangeError === null && (
        <div style={{ marginTop: space[3] }}>
          <ErrorBanner
            message={errorMessage(query.error, 'Unable to load spending by category. Please try again.')}
            onRetry={() => void query.refetch()}
          />
        </div>
      )}

      {showSkeleton ? (
        <ReportSkeleton label="Loading spending by category" />
      ) : valid && report && report.items.length === 0 ? (
        <p data-testid="category-empty" style={{ margin: `${space[4]} 0 0`, color: colors.textSecondary }}>
          No spending in this period.
        </p>
      ) : valid && report ? (
        <table className="pt-report-table" style={{ marginTop: space[4] }}>
          <thead>
            <tr>
              <th scope="col">Category</th>
              <th scope="col" className="pt-num">
                Amount (฿)
              </th>
              <th scope="col" className="pt-num">
                Share
              </th>
            </tr>
          </thead>
          <tbody>
            {report.items.map((item) => {
              const share = formatBasisPoints(item.shareBasisPoints);
              return (
                <tr key={item.accountId} data-testid="category-row">
                  <th scope="row">
                    <span style={{ overflowWrap: 'anywhere' }}>
                      {item.name}
                      {item.isArchived && <span style={{ color: colors.textMuted }}> (archived)</span>}
                    </span>
                    {/* The bar sits under the name, and its share is also given in text (NFR-08). */}
                    <div
                      role="meter"
                      aria-label={`${item.name} share`}
                      aria-valuemin={0}
                      aria-valuemax={10000}
                      aria-valuenow={item.shareBasisPoints}
                      aria-valuetext={share}
                      className="pt-share-bar"
                    >
                      <span style={{ width: share, backgroundColor: BAR_COLOR }} />
                    </div>
                  </th>
                  <td data-testid="category-amount" className="pt-num">
                    {formatSatang(item.amount)}
                  </td>
                  <td data-testid="category-share" className="pt-num">
                    {share}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Total</th>
              <td data-testid="category-total" className="pt-num">
                {formatSatang(report.total)}
              </td>
              <td className="pt-num">{report.items.length > 0 ? '100.00%' : ''}</td>
            </tr>
          </tfoot>
        </table>
      ) : null}
    </section>
  );
};

/** FR-24: income, expense and net for each month of a year, with the year totals. */
const MonthlySection: React.FC = () => {
  const { refetchUser } = useAuth();
  const [yearText, setYearText] = useState(() => bangkokToday().slice(0, 4));
  const year = parseYear(yearText);
  const [lastValidYear, setLastValidYear] = useState<number>(() => Number(bangkokToday().slice(0, 4)));
  if (year !== null && year !== lastValidYear) setLastValidYear(year);

  const query = useQuery({
    queryKey: [...reportsQueryKey, 'monthly', year],
    queryFn: () => fetchMonthlyReport(year!),
    enabled: year !== null,
  });
  const unauthenticated = errorCode(query.error) === 'UNAUTHENTICATED';
  // An expired session re-checks the user, and the route guard then sends them to /login.
  useEffect(() => {
    if (unauthenticated) void refetchUser();
  }, [unauthenticated, refetchUser]);

  // S3-04 (NFR-08): a server VALIDATION_ERROR on the year is shown under Year, not as a Retry banner.
  const serverYearIssue = year !== null && !query.isFetching ? validationIssues(query.error, YEAR_FIELDS).year : undefined;
  const yearError = year === null ? `Enter a year from ${MIN_YEAR} to ${MAX_YEAR}.` : (serverYearIssue ?? null);

  const report = query.data;
  const showSkeleton = year !== null && (query.isPending || (query.isError && query.isFetching));
  const stepYear = (delta: number) => {
    const next = Math.min(MAX_YEAR, Math.max(MIN_YEAR, lastValidYear + delta));
    setYearText(String(next));
  };

  return (
    <section aria-labelledby="reports-monthly-heading" className="pt-card pt-report-card" style={cardStyle}>
      <h3 id="reports-monthly-heading" style={sectionHeading}>
        Monthly report
      </h3>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: space[2], flexWrap: 'wrap' }}>
        <button
          type="button"
          className="pt-btn-secondary"
          style={{ minWidth: '2.375rem' }}
          data-testid="reports-year-prev"
          aria-label="Previous year"
          disabled={lastValidYear <= MIN_YEAR}
          onClick={() => stepYear(-1)}
        >
          ‹
        </button>
        <label style={{ flex: '0 1 8rem', minWidth: 0, fontSize: font.size.sm, color: colors.textSecondary }}>
          Year
          <input
            type="text"
            inputMode="numeric"
            data-testid="reports-year"
            value={yearText}
            aria-invalid={yearError !== null ? true : undefined}
            aria-describedby={yearError !== null ? 'reports-year-error' : undefined}
            onChange={(event) => setYearText(event.target.value.trim())}
            className={`pt-glass-input${yearError !== null ? ' pt-glass-input--error' : ''}`}
            style={{ marginTop: space[1] }}
          />
        </label>
        <button
          type="button"
          className="pt-btn-secondary"
          style={{ minWidth: '2.375rem' }}
          data-testid="reports-year-next"
          aria-label="Next year"
          disabled={lastValidYear >= MAX_YEAR}
          onClick={() => stepYear(1)}
        >
          ›
        </button>
      </div>
      {yearError !== null && (
        <p id="reports-year-error" data-testid="reports-year-error" role="status" style={errorText}>
          {yearError}
        </p>
      )}

      {year !== null && query.isError && !query.isFetching && !unauthenticated && serverYearIssue === undefined && (
        <div style={{ marginTop: space[3] }}>
          <ErrorBanner
            message={errorMessage(query.error, 'Unable to load the monthly report. Please try again.')}
            onRetry={() => void query.refetch()}
          />
        </div>
      )}

      {showSkeleton ? (
        <ReportSkeleton label="Loading the monthly report" />
      ) : year !== null && report ? (
        <>
          {report.totals.income === 0 && report.totals.expense === 0 && (
            <p data-testid="monthly-empty" style={{ margin: `${space[3]} 0 0`, color: colors.textSecondary }}>
              No income or expense recorded in {report.year}.
            </p>
          )}
          <div className="pt-table-scroll" style={{ marginTop: space[4] }}>
            <table className="pt-report-table pt-report-table--monthly">
              <thead>
                <tr>
                  <th scope="col">Month</th>
                  <th scope="col" className="pt-num">
                    Income
                  </th>
                  <th scope="col" className="pt-num">
                    Expense
                  </th>
                  <th scope="col" className="pt-num">
                    Net
                  </th>
                </tr>
              </thead>
              <tbody>
                {report.months.map((row) => (
                  <tr key={row.month} data-testid="month-row">
                    <th scope="row">
                      {/* Phones show the short name, so the four columns fit 360 px without wrapping. */}
                      <span className="pt-month-long">{MONTH_NAMES[row.month - 1]}</span>
                      <span className="pt-month-short">{MONTH_NAMES[row.month - 1].slice(0, 3)}</span>
                    </th>
                    <td data-testid="month-income" className="pt-num">
                      {formatSatang(row.income)}
                    </td>
                    <td data-testid="month-expense" className="pt-num">
                      {formatSatang(row.expense)}
                    </td>
                    <td data-testid="month-net" className="pt-num" style={row.net < 0 ? { color: NEGATIVE_COLOR } : undefined}>
                      {formatNet(row.net)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr data-testid="monthly-total">
                  <th scope="row">Total {report.year}</th>
                  <td className="pt-num">{formatSatang(report.totals.income)}</td>
                  <td className="pt-num">{formatSatang(report.totals.expense)}</td>
                  <td className="pt-num" style={report.totals.net < 0 ? { color: NEGATIVE_COLOR } : undefined}>
                    {formatNet(report.totals.net)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      ) : null}
    </section>
  );
};

/** F-16 Reports screen (f-16 §2.2): category spending and the monthly report. */
export const ReportsPage: React.FC = () => {
  return (
    <AppShell>
      <div>
        <div style={{ marginBottom: space[6] }}>
          <h2 style={{ fontSize: font.size['2xl'], fontWeight: font.weight.semibold, color: colors.textPrimary, marginBottom: space[2] }}>
            Reports
          </h2>
          <p style={{ color: colors.textMuted, margin: 0 }}>Where your money goes, and how each month adds up, in Thai Baht.</p>
        </div>
        <CategorySection />
        <MonthlySection />
      </div>
    </AppShell>
  );
};
