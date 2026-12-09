import React, { useState } from 'react';
import type { Account, AccountType } from '../types/account.types';
import {
  AppliedFilters,
  draftFromFilters,
  draftToFilters,
  FilterDraft,
  FilterErrorField,
  FilterErrors,
  validateDraft,
} from '../utils/history-filters';
import { colors, font, space } from '../styles/theme';

interface HistoryFilterPanelProps {
  /** The applied filters; the panel starts from them (the page remounts it when they change). */
  filters: AppliedFilters;
  accounts: Account[];
  /** Server validation errors by parameter, shown on the named field (f-14 §2.2). */
  serverErrors: FilterErrors;
  /** Collapsed state below 640 px (the toggle lives on the page). */
  open: boolean;
  onApply: (filters: AppliedFilters) => void;
  onClear: () => void;
}

const ACCOUNT_GROUPS: Array<{ type: AccountType; label: string }> = [
  { type: 'CASH', label: 'Cash' },
  { type: 'LOAN_TAKEN', label: 'Loan Taken' },
  { type: 'LOAN_GIVEN', label: 'Loan Given' },
];

const CATEGORY_GROUPS: Array<{ type: AccountType; label: string }> = [
  { type: 'INCOME', label: 'Income' },
  { type: 'EXPENSE', label: 'Expense' },
];

const labelStyle: React.CSSProperties = {
  display: 'block',
  marginBottom: space[1],
  fontSize: font.size.sm,
  fontWeight: font.weight.medium,
  color: colors.textSecondary,
};

const AccountOptions: React.FC<{ accounts: Account[]; groups: Array<{ type: AccountType; label: string }> }> = ({
  accounts,
  groups,
}) => (
  <>
    {groups.map((group) => {
      const members = accounts.filter((account) => account.type === group.type);
      if (members.length === 0) return null;
      return (
        <optgroup key={group.type} label={group.label}>
          {members.map((account) => (
            <option key={account.id} value={account.id}>
              {account.isArchived ? `${account.name} (archived)` : account.name}
            </option>
          ))}
        </optgroup>
      );
    })}
  </>
);

/**
 * F-14 filter panel (f-14 §2.2): date range, account, category, text, amount range and
 * Favorites only. Validation runs as the User types; Apply is disabled while any field is invalid.
 */
export const HistoryFilterPanel: React.FC<HistoryFilterPanelProps> = ({
  filters,
  accounts,
  serverErrors,
  open,
  onApply,
  onClear,
}) => {
  const [draft, setDraft] = useState<FilterDraft>(() => draftFromFilters(filters));
  const [edited, setEdited] = useState(false);
  const clientErrors = validateDraft(draft);
  // A server error describes the applied filters; once the User edits, the inline checks take over.
  const errors: FilterErrors = edited ? clientErrors : { ...serverErrors, ...clientErrors };
  const invalid = Object.keys(clientErrors).length > 0;

  const update = <K extends keyof FilterDraft>(key: K, value: FilterDraft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setEdited(true);
  };

  const fieldProps = (field: FilterErrorField) => ({
    id: `filter-${field === 'minAmount' ? 'min' : field === 'maxAmount' ? 'max' : field}`,
    className: errors[field] ? 'pt-glass-input pt-glass-input--error' : 'pt-glass-input',
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? `filter-${field}-error` : undefined,
  });

  const fieldError = (field: FilterErrorField, testId: string) =>
    errors[field] ? (
      <span id={`filter-${field}-error`} data-testid={testId} role="alert" className="pt-field-error">
        {errors[field]}
      </span>
    ) : null;

  return (
    <form
      id="history-filters"
      data-testid="history-filters"
      aria-label="Filter transactions"
      className="pt-card pt-filter-panel"
      data-open={open ? 'true' : 'false'}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!invalid) onApply(draftToFilters(draft));
      }}
    >
      <div className="pt-filter-grid">
        <div>
          <label htmlFor="filter-from" style={labelStyle}>
            Date from
          </label>
          <input type="date" {...fieldProps('from')} value={draft.from} onChange={(e) => update('from', e.target.value)} />
          {fieldError('from', 'filter-from-error')}
        </div>
        <div>
          <label htmlFor="filter-to" style={labelStyle}>
            Date to
          </label>
          <input type="date" {...fieldProps('to')} value={draft.to} onChange={(e) => update('to', e.target.value)} />
          {fieldError('to', 'filter-to-error')}
        </div>
        <div>
          <label htmlFor="filter-accountId" style={labelStyle}>
            Account
          </label>
          <select {...fieldProps('accountId')} value={draft.accountId} onChange={(e) => update('accountId', e.target.value)}>
            <option value="">Any account</option>
            <AccountOptions accounts={accounts} groups={ACCOUNT_GROUPS} />
          </select>
          {fieldError('accountId', 'filter-account-error')}
        </div>
        <div>
          <label htmlFor="filter-categoryId" style={labelStyle}>
            Category
          </label>
          <select {...fieldProps('categoryId')} value={draft.categoryId} onChange={(e) => update('categoryId', e.target.value)}>
            <option value="">Any category</option>
            <AccountOptions accounts={accounts} groups={CATEGORY_GROUPS} />
          </select>
          {fieldError('categoryId', 'filter-category-error')}
        </div>
        <div>
          <label htmlFor="filter-q" style={labelStyle}>
            Text
          </label>
          <input
            type="search"
            {...fieldProps('q')}
            value={draft.q}
            placeholder="Memo or line note"
            onChange={(e) => update('q', e.target.value)}
          />
          {fieldError('q', 'filter-q-error')}
        </div>
        <div>
          <label htmlFor="filter-min" style={labelStyle}>
            Minimum amount (THB)
          </label>
          <input
            type="text"
            inputMode="decimal"
            {...fieldProps('minAmount')}
            value={draft.minAmount}
            placeholder="0.00"
            onChange={(e) => update('minAmount', e.target.value)}
          />
          {fieldError('minAmount', 'filter-min-error')}
        </div>
        <div>
          <label htmlFor="filter-max" style={labelStyle}>
            Maximum amount (THB)
          </label>
          <input
            type="text"
            inputMode="decimal"
            {...fieldProps('maxAmount')}
            value={draft.maxAmount}
            placeholder="0.00"
            onChange={(e) => update('maxAmount', e.target.value)}
          />
          {fieldError('maxAmount', 'filter-max-error')}
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end' }}>
          <label
            htmlFor="filter-favorite"
            style={{ display: 'flex', alignItems: 'center', gap: space[2], fontSize: font.size.sm, color: colors.textSecondary, paddingBottom: space[3] }}
          >
            <input
              id="filter-favorite"
              type="checkbox"
              checked={draft.favorite}
              onChange={(e) => update('favorite', e.target.checked)}
            />
            Favorites only
          </label>
        </div>
      </div>
      <div style={{ display: 'flex', gap: space[2], flexWrap: 'wrap', marginTop: space[3] }}>
        <button type="submit" className="pt-btn-primary" data-testid="filters-apply" disabled={invalid}>
          Apply
        </button>
        <button type="button" className="pt-btn-secondary" data-testid="filters-clear" onClick={onClear}>
          Clear filters
        </button>
      </div>
    </form>
  );
};
