import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AppShell } from '../components/AppShell';
import { CreateUserDialog } from '../components/CreateUserDialog';
import { ErrorBanner } from '../components/ErrorBanner';
import { Icon } from '../components/Icon';
import { useAuth } from '../context/AuthContext';
import { adminUsersQueryKey, fetchUsers, updateUserStatus } from '../api/admin.api';
import { errorCode, errorMessage } from '../api/http';
import { AdminUser, AdminUsersResponse } from '../types/admin.types';
import { colors, font, radius, space, zIndex } from '../styles/theme';

const PAGE_LIMIT = 50;
const SKELETON_ROWS = 4;

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

const cardStyle: React.CSSProperties = {
  borderRadius: radius.xl,
  overflow: 'hidden',
};

/** "System Admin" → "SA", "Alice User" → "AU", "Bob" → "B". */
function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? '') : '';
  return (first + last).toUpperCase() || '?';
}

const skeletonBar: React.CSSProperties = {
  display: 'inline-block',
  height: '0.85rem',
  borderRadius: radius.full,
  backgroundColor: '#E8E2D6',
};

const SkeletonTable: React.FC = () => (
  <div data-testid="admin-users-skeleton" role="status" aria-live="polite" aria-label="Loading users">
    <div className="pt-card" style={{ ...cardStyle, padding: space[4] }}>
      {Array.from({ length: SKELETON_ROWS }).map((_, index) => (
        <div
          key={index}
          style={{
            display: 'flex',
            gap: space[4],
            padding: `${space[3]} 0`,
            borderBottom: index < SKELETON_ROWS - 1 ? `1px solid ${colors.border}` : 'none',
          }}
        >
          <span style={{ ...skeletonBar, width: '28%' }} />
          <span style={{ ...skeletonBar, width: '30%' }} />
          <span style={{ ...skeletonBar, width: '12%' }} />
          <span style={{ ...skeletonBar, width: '14%' }} />
          <span style={{ ...skeletonBar, width: '10%' }} />
        </div>
      ))}
    </div>
  </div>
);

interface PendingChange {
  user: AdminUser;
  nextActive: boolean;
}

export const AdminUsersPage: React.FC = () => {
  const { user: currentUser, refetchUser } = useAuth();
  const queryClient = useQueryClient();
  const usersQuery = useQuery({ queryKey: adminUsersQueryKey, queryFn: () => fetchUsers(PAGE_LIMIT, 0) });

  const [pending, setPending] = useState<PendingChange | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [createdName, setCreatedName] = useState<string | null>(null);

  const users = usersQuery.data?.items ?? [];
  const activeCount = users.filter((item) => item.isActive).length;
  // Skeleton on the first load and while Retry recovers from an error.
  const isLoading = usersQuery.isPending || (usersQuery.isError && usersQuery.isFetching);

  // An expired session re-checks the user, and the route guard then sends them to /login.
  const unauthenticated = errorCode(usersQuery.error) === 'UNAUTHENTICATED';
  useEffect(() => {
    if (unauthenticated) void refetchUser();
  }, [unauthenticated, refetchUser]);

  const loadError =
    usersQuery.isError && !usersQuery.isFetching && !unauthenticated
      ? errorMessage(usersQuery.error, 'Unable to load users. Please try again.')
      : null;

  // Close the confirmation dialog with Escape unless a save is in flight.
  useEffect(() => {
    if (!pending) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSaving) {
        setPending(null);
        setActionError(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pending, isSaving]);

  const openConfirm = (target: AdminUser) => {
    setActionError(null);
    setPending({ user: target, nextActive: !target.isActive });
  };

  const closeConfirm = () => {
    if (isSaving) return;
    setPending(null);
    setActionError(null);
  };

  const confirmStatusChange = async () => {
    if (!pending) return;
    setIsSaving(true);
    setActionError(null);
    try {
      const updated = await updateUserStatus(pending.user.id, pending.nextActive);
      // The row updates in place at once; the refetch then confirms it.
      queryClient.setQueryData<AdminUsersResponse>(adminUsersQueryKey, (previous) =>
        previous ? { ...previous, items: previous.items.map((item) => (item.id === updated.id ? updated : item)) } : previous
      );
      void queryClient.invalidateQueries({ queryKey: adminUsersQueryKey });
      setPending(null);
    } catch (error) {
      if (errorCode(error) === 'UNAUTHENTICATED') {
        await refetchUser();
        return;
      }
      setActionError(errorMessage(error, 'Unable to update this user. Please try again.'));
    } finally {
      setIsSaving(false);
    }
  };

  const openCreate = () => {
    setCreatedName(null);
    setIsCreating(true);
  };

  // f-17 §1 step 3: close, reload the list and tell the Administrator to hand the password over.
  const onUserCreated = (created: AdminUser) => {
    setIsCreating(false);
    setCreatedName(created.displayName);
    void queryClient.invalidateQueries({ queryKey: adminUsersQueryKey });
  };

  return (
    <AppShell>
      <div>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: space[3],
            marginBottom: '1.5rem',
          }}
        >
          <div style={{ minWidth: 0 }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 600, color: '#0f172a', marginBottom: '0.5rem' }}>
              User Account Administration
            </h2>
            <p style={{ color: '#64748b', margin: 0 }}>Manage platform users and access activation.</p>
          </div>
          <button type="button" className="pt-btn-primary" data-testid="create-user-open" onClick={openCreate}>
            <Icon name="person_add" size={1.125} />
            Create user
          </button>
        </div>

        {createdName && (
          <div
            role="status"
            data-testid="create-user-success"
            style={{
              marginBottom: space[4],
              padding: `${space[3]} ${space[4]}`,
              borderRadius: radius.md,
              border: '1px solid rgba(22, 101, 52, 0.25)',
              backgroundColor: 'rgba(22, 101, 52, 0.08)',
              color: '#166534',
              fontSize: font.size.sm,
            }}
          >
            {createdName} was created. Give them the initial password yourself; Pangtao does not send it.
          </div>
        )}

        {loadError && <ErrorBanner message={loadError} onRetry={() => void usersQuery.refetch()} />}

        {isLoading ? (
          <SkeletonTable />
        ) : usersQuery.isError ? null : users.length === 0 ? (
          <div
            data-testid="admin-users-empty"
            className="pt-card" style={{ ...cardStyle, padding: space[8], textAlign: 'center', color: colors.textMuted }}
          >
            No users found.
          </div>
        ) : (
          <div className="pt-card" style={cardStyle}>
            <div
              className="pt-section-head"
              style={{ display: 'flex', alignItems: 'center', gap: space[3] }}
            >
              <span style={{ display: 'inline-flex', color: colors.cobalt }}>
                <Icon name="group" size={1.75} />
              </span>
              <div>
                <h3 style={{ fontSize: font.size.lg, fontWeight: font.weight.semibold, color: colors.textPrimary, margin: 0, lineHeight: 1.25 }}>
                  All users
                </h3>
                <p style={{ fontSize: font.size.xs, color: colors.textMuted, margin: 0 }}>
                  {users.length} total · {activeCount} active · {users.length - activeCount} disabled
                </p>
              </div>
            </div>

            <div className="pt-admin-table-wrap">
              <table className="pt-admin-table" aria-label="Platform users">
                <thead>
                  <tr>
                    <th scope="col">Name</th>
                    <th scope="col">Email</th>
                    <th scope="col">Role</th>
                    <th scope="col">Status</th>
                    <th scope="col">Created</th>
                    <th scope="col">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((item) => {
                    const isSelf = currentUser?.id === item.id;
                    const isAdmin = item.role === 'ADMIN';
                    return (
                      <tr key={item.id} data-testid={`user-row-${item.email}`}>
                        <td data-label="Name">
                          <span className="pt-user-cell">
                            <span className={`pt-avatar${isAdmin ? ' pt-avatar--admin' : ''}`} aria-hidden="true">
                              {initials(item.displayName)}
                            </span>
                            <span style={{ fontWeight: font.weight.semibold, minWidth: 0 }}>
                              {item.displayName}
                              {isSelf && <span className="pt-you-badge">You</span>}
                            </span>
                          </span>
                        </td>
                        <td data-label="Email" className="pt-cell-muted">
                          {item.email}
                        </td>
                        <td data-label="Role">
                          <span className={`pt-role-pill${isAdmin ? ' pt-role-pill--admin' : ''}`}>{item.role}</span>
                        </td>
                        <td data-label="Status">
                          <span
                            data-testid={`user-status-${item.email}`}
                            className={`pt-status-badge ${item.isActive ? 'pt-status-badge--active' : 'pt-status-badge--disabled'}`}
                          >
                            {item.isActive ? 'Active' : 'Disabled'}
                          </span>
                        </td>
                        <td data-label="Created" className="pt-cell-muted" style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                          {formatDate(item.createdAt)}
                        </td>
                        <td data-label="Action">
                          <span
                            title={isSelf ? 'You cannot disable your own account' : undefined}
                            style={{ display: 'inline-block' }}
                          >
                            <button
                              type="button"
                              data-testid={`toggle-${item.email}`}
                              className={`pt-action-btn ${item.isActive ? 'pt-action-btn--danger' : 'pt-action-btn--ok'}`}
                              disabled={isSelf}
                              title={isSelf ? 'You cannot disable your own account' : undefined}
                              aria-label={
                                isSelf
                                  ? 'You cannot disable your own account'
                                  : `${item.isActive ? 'Disable' : 'Enable'} ${item.displayName}`
                              }
                              onClick={() => openConfirm(item)}
                            >
                              <Icon name={item.isActive ? 'block' : 'check_circle'} size={1} />
                              {item.isActive ? 'Disable' : 'Enable'}
                            </button>
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {isCreating && <CreateUserDialog onClose={() => setIsCreating(false)} onCreated={onUserCreated} />}

      {pending && (
        <div
          data-testid="confirm-modal"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: zIndex.modal,
            backgroundColor: 'rgba(15, 30, 51, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: space[4],
          }}
          onClick={closeConfirm}
        >
          <div
            role="dialog"
            className="pt-card-solid"
            aria-modal="true"
            aria-labelledby="confirm-title"
            style={{
              width: '100%',
              maxWidth: '420px',
              borderRadius: radius.xl,
              padding: space[6],
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <h3 id="confirm-title" style={{ marginTop: 0, marginBottom: space[2], fontSize: font.size.lg }}>
              {pending.nextActive ? 'Enable' : 'Disable'} {pending.user.displayName}?
            </h3>
            <p style={{ marginTop: 0, marginBottom: space[5], color: colors.textSecondary, fontSize: font.size.sm }}>
              {pending.nextActive
                ? 'They will be able to log in and start a new session again.'
                : 'This immediately signs them out of every active session and blocks further logins.'}
            </p>

            {actionError && (
              <div role="alert" className="pt-error-banner" style={{ marginBottom: space[4] }}>
                {actionError}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: space[2] }}>
              <button
                type="button"
                onClick={closeConfirm}
                disabled={isSaving}
                style={{
                  padding: '0.45rem 0.9rem',
                  borderRadius: radius.md,
                  border: `1px solid ${colors.border}`,
                  backgroundColor: colors.porcelain,
                  color: colors.textPrimary,
                  fontWeight: font.weight.medium,
                  cursor: isSaving ? 'not-allowed' : 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="confirm-status-change"
                onClick={() => void confirmStatusChange()}
                disabled={isSaving}
                className="pt-btn-primary"
              >
                {isSaving ? 'Saving…' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
};
