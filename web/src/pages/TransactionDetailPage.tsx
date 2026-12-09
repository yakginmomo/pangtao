import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AppShell } from '../components/AppShell';
import { ErrorBanner } from '../components/ErrorBanner';
import { FavoriteButton } from '../components/FavoriteButton';
import { Icon } from '../components/Icon';
import { TransactionKindBadge, VoidedBadge } from '../components/TransactionKindBadge';
import { VoidTransactionDialog } from '../components/VoidTransactionDialog';
import { useAuth } from '../context/AuthContext';
import { fetchTransaction, transactionsQueryKey } from '../api/transactions.api';
import { errorCode, errorMessage } from '../api/http';
import { formatSatang } from '../utils/money';
import { bangkokToday, formatCalendarDate } from '../utils/date';
import { colors, font, radius, space } from '../styles/theme';

const cardStyle: React.CSSProperties = {
  borderRadius: radius.xl,
  padding: space[5],
  display: 'flex',
  flexDirection: 'column',
  gap: space[4],
};

const skeletonBar: React.CSSProperties = {
  display: 'block',
  height: '0.85rem',
  borderRadius: radius.full,
  backgroundColor: '#E8E2D6',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: font.size.xs,
  fontWeight: font.weight.semibold,
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
  color: colors.textMuted,
};

/** An ISO timestamp as the Bangkok calendar day it fell on, e.g. `27 Nov 2026`. */
const formatTimestampDate = (iso: string): string => formatCalendarDate(bangkokToday(new Date(iso)));

const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div style={{ minWidth: 0 }}>
    <span style={labelStyle}>{label}</span>
    <span style={{ display: 'block', fontSize: font.size.base, color: colors.textPrimary, overflowWrap: 'anywhere' }}>{children}</span>
  </div>
);

/**
 * f-07 workflow step 5 / FR-25: one transaction with every allocation line and its note.
 * f-13 §2.2: Edit and Void for an active Payment or Receipt; a voided one is marked and has no
 * actions; an opening balance points to the Dashboard.
 */
export const TransactionDetailPage: React.FC = () => {
  const { id = '' } = useParams();
  const { refetchUser } = useAuth();
  const [confirmingVoid, setConfirmingVoid] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const detailQuery = useQuery({
    queryKey: [...transactionsQueryKey, 'detail', id],
    queryFn: () => fetchTransaction(id),
  });

  const code = errorCode(detailQuery.error);
  useEffect(() => {
    if (code === 'UNAUTHENTICATED') void refetchUser();
  }, [code, refetchUser]);

  // A malformed id (400) and another user's or unknown id (404) both mean "nothing to show here".
  const notFound = code === 'NOT_FOUND' || code === 'VALIDATION_ERROR';
  const transaction = detailQuery.data;
  const voided = transaction?.voidedAt != null;
  const editable = transaction !== undefined && !voided && transaction.kind !== 'OPENING_BALANCE';
  const edited = transaction !== undefined && Date.parse(transaction.updatedAt) > Date.parse(transaction.createdAt);
  const struck: React.CSSProperties = voided ? { textDecoration: 'line-through', color: colors.textMuted } : {};

  return (
    <AppShell>
      {/* The same 760 px column as New and Edit transaction. */}
      <div style={{ maxWidth: '760px', margin: '0 auto' }}>
        <Link
          to="/transactions"
          className="pt-icon-link"
          style={{ color: colors.cobalt, fontSize: font.size.sm, display: 'inline-flex', alignItems: 'center', gap: space[1] }}
        >
          <Icon name="arrow_back" size={1.125} />
          <span>Back to history</span>
        </Link>
        <h2 style={{ fontSize: font.size['2xl'], fontWeight: font.weight.semibold, color: colors.textPrimary, margin: `${space[3]} 0 ${space[6]}` }}>
          Transaction detail
        </h2>

        {notice && (
          <div role="status" data-testid="transaction-notice" className="pt-error-banner">
            {notice}
          </div>
        )}

        {detailQuery.isError && !notFound && !detailQuery.isFetching && (
          <ErrorBanner
            message={errorMessage(detailQuery.error, 'Unable to load this transaction. Please try again.')}
            onRetry={() => void detailQuery.refetch()}
          />
        )}

        {detailQuery.isPending || detailQuery.isFetching ? (
          <div role="status" aria-label="Loading transaction" className="pt-card" style={cardStyle}>
            <span style={{ ...skeletonBar, width: '35%', height: '1.1rem' }} />
            <span style={{ ...skeletonBar, width: '60%' }} />
            <span style={{ ...skeletonBar, width: '50%' }} />
          </div>
        ) : notFound ? (
          <div data-testid="transaction-not-found" className="pt-card" style={cardStyle}>
            <p style={{ margin: 0, color: colors.textSecondary }}>Transaction not found.</p>
          </div>
        ) : transaction ? (
          <section data-testid="transaction-detail" className="pt-card" style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: space[3], flexWrap: 'wrap' }}>
              <span style={{ display: 'inline-flex', gap: space[2], flexWrap: 'wrap' }}>
                <TransactionKindBadge kind={transaction.kind} />
                {voided && <VoidedBadge testId="transaction-voided-badge" />}
              </span>
              <span
                data-testid="transaction-total"
                style={{ fontSize: font.size.xl, fontWeight: font.weight.bold, fontVariantNumeric: 'tabular-nums', ...struck }}
              >
                {formatSatang(transaction.totalAmount)}
              </span>
            </div>
            {(voided || edited) && (
              <p style={{ margin: 0, fontSize: font.size.sm, color: colors.textMuted, display: 'flex', gap: space[3], flexWrap: 'wrap' }}>
                {voided && <span data-testid="transaction-voided-on">Voided on {formatTimestampDate(transaction.voidedAt!)}</span>}
                {edited && <span data-testid="transaction-edited">Edited {formatTimestampDate(transaction.updatedAt)}</span>}
              </p>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(12rem, 100%), 1fr))', gap: space[4] }}>
              <Field label="Date">{formatCalendarDate(transaction.txnDate)}</Field>
              <Field label="Source account">{transaction.accountName}</Field>
              <Field label="Memo">{transaction.memo ?? '—'}</Field>
            </div>

            <div>
              <span style={labelStyle}>Allocation lines</span>
              {transaction.lines.length === 0 ? (
                <p style={{ margin: `${space[2]} 0 0`, fontSize: font.size.sm, color: colors.textMuted }}>
                  An opening balance has no allocation lines.
                </p>
              ) : (
                <ul style={{ listStyle: 'none', margin: `${space[2]} 0 0`, padding: 0 }}>
                  {transaction.lines.map((line, index) => (
                    <li
                      key={line.id}
                      data-testid="detail-line"
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: space[3],
                        flexWrap: 'wrap',
                        padding: `${space[2]} 0`,
                        borderTop: index === 0 ? 'none' : `1px solid ${colors.border}`,
                      }}
                    >
                      <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                        <span style={{ display: 'block', color: colors.textPrimary }}>{line.targetAccountName}</span>
                        {line.note && <span style={{ display: 'block', fontSize: font.size.sm, color: colors.textMuted }}>{line.note}</span>}
                      </span>
                      <span style={{ fontWeight: font.weight.semibold, fontVariantNumeric: 'tabular-nums', ...struck }}>
                        {formatSatang(line.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {transaction.kind === 'OPENING_BALANCE' && (
              <p data-testid="transaction-opening-note" style={{ margin: 0, fontSize: font.size.sm, color: colors.textSecondary }}>
                Change it from the Dashboard
              </p>
            )}
            {transaction.kind !== 'OPENING_BALANCE' && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: space[2], flexWrap: 'wrap' }}>
                <FavoriteButton transaction={transaction} showLabel onNotice={setNotice} />
                <div style={{ display: 'flex', gap: space[2], flexWrap: 'wrap', marginLeft: 'auto' }}>
                  <Link
                    to={`/transactions/new?duplicateOf=${transaction.id}`}
                    data-testid="transaction-duplicate"
                    className="pt-pill-btn"
                    style={{ textDecoration: 'none' }}
                  >
                    <Icon name="content_copy" size={0.95} />
                    <span>Duplicate</span>
                  </Link>
                  {editable && (
                    <>
                      <button
                        type="button"
                        data-testid="transaction-void"
                        onClick={() => {
                          setNotice(null);
                          setConfirmingVoid(true);
                        }}
                        className="pt-pill-btn"
                      >
                        Void
                      </button>
                      <Link to={`/transactions/${transaction.id}/edit`} data-testid="transaction-edit" className="pt-btn-primary" style={{ textDecoration: 'none' }}>
                        Edit
                      </Link>
                    </>
                  )}
                </div>
              </div>
            )}
          </section>
        ) : null}
      </div>
      {confirmingVoid && transaction && (
        <VoidTransactionDialog transaction={transaction} onClose={() => setConfirmingVoid(false)} onConflict={setNotice} />
      )}
    </AppShell>
  );
};
