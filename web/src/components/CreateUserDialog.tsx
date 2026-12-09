import React, { useEffect, useState } from 'react';
import { createUser } from '../api/admin.api';
import { errorCode, errorMessage } from '../api/http';
import { useAuth } from '../context/AuthContext';
import { AdminUser } from '../types/admin.types';
import { ApiErrorResponse } from '../types/auth.types';
import { colors, font, radius, space, zIndex } from '../styles/theme';

interface CreateUserDialogProps {
  onClose: () => void;
  onCreated: (user: AdminUser) => void;
}

type Field = 'email' | 'displayName' | 'password';
type FieldErrors = Partial<Record<Field, string>>;

const FIELDS: readonly Field[] = ['email', 'displayName', 'password'];

// The pattern Zod 3's `.email()` uses on the server (CreateUserSchema), so the dialog never
// sends an email the server would reject; the server stays authoritative.
const EMAIL_PATTERN = /^(?!\.)(?!.*\.\.)([A-Z0-9_'+\-.]*)[A-Z0-9_+-]@([A-Z0-9][A-Z0-9-]*\.)+[A-Z]{2,}$/i;

/** f-17 §1: the same rules as CreateUserSchema, so an invalid request is never sent. */
function validate(email: string, displayName: string, password: string): FieldErrors {
  const errors: FieldErrors = {};
  const normalisedEmail = email.trim().toLowerCase();
  if (normalisedEmail === '') errors.email = 'Email is required';
  else if (!EMAIL_PATTERN.test(normalisedEmail) || normalisedEmail.length > 254) errors.email = 'Enter a valid email address';

  const name = displayName.trim();
  if (name === '') errors.displayName = 'Display name is required';
  else if (name.length > 100) errors.displayName = 'Display name must be at most 100 characters';

  if (password.length < 12 || password.length > 128) errors.password = 'Password must be 12 to 128 characters';
  else if (password.toLowerCase() === normalisedEmail) errors.password = 'Password must not be the email';
  return errors;
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  marginBottom: space[2],
  fontSize: font.size.sm,
  fontWeight: font.weight.medium,
  color: colors.textSecondary,
};

/**
 * f-17 §2.2: Create user dialog. The password lives only in this component's state, so it
 * is gone once the dialog closes (the parent unmounts it).
 */
export const CreateUserDialog: React.FC<CreateUserDialogProps> = ({ onClose, onCreated }) => {
  const { refetchUser } = useAuth();
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const clientErrors = validate(email, displayName, password);
  const isValid = Object.keys(clientErrors).length === 0;
  const shownError = (field: Field): string | undefined =>
    (touched[field] ? clientErrors[field] : undefined) ?? serverErrors[field];

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSaving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSaving, onClose]);

  const close = () => {
    if (!isSaving) onClose();
  };

  const change = (field: Field, value: string) => {
    if (field === 'email') setEmail(value);
    else if (field === 'displayName') setDisplayName(value);
    else setPassword(value);
    setTouched((previous) => ({ ...previous, [field]: true }));
    setServerErrors((previous) => ({ ...previous, [field]: undefined }));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    // Enter can submit while Create is disabled: show every error and send nothing.
    if (!isValid || isSaving) {
      setTouched({ email: true, displayName: true, password: true });
      return;
    }
    setBannerError(null);
    setIsSaving(true);
    try {
      const user = await createUser({ email: email.trim(), displayName: displayName.trim(), password });
      onCreated(user);
    } catch (error) {
      // F-01 §2.2: a 401 means the session expired; re-check the user so the route guard redirects.
      if (errorCode(error) === 'UNAUTHENTICATED') {
        await refetchUser();
        return;
      }
      if (errorCode(error) === 'EMAIL_EXISTS') {
        setServerErrors({ email: 'A user with this email already exists.' });
        return;
      }
      const details = (error as Partial<ApiErrorResponse> | undefined)?.error?.details ?? [];
      const mapped: FieldErrors = {};
      for (const detail of details) {
        const field = FIELDS.find((name) => name === detail.field);
        if (field && !mapped[field]) mapped[field] = detail.issue;
      }
      if (Object.keys(mapped).length > 0) setServerErrors(mapped);
      else setBannerError(errorMessage(error, 'Unable to create this user. Please try again.'));
    } finally {
      setIsSaving(false);
    }
  };

  const fieldProps = (field: Field, id: string) => {
    const error = shownError(field);
    return {
      id,
      className: `pt-glass-input${error ? ' pt-glass-input--error' : ''}`,
      'aria-invalid': error !== undefined,
      'aria-describedby': `${id}-error`,
    };
  };

  const errorSlot = (field: Field, id: string, hint?: string) => {
    const error = shownError(field);
    return (
      <div className="pt-field-error-slot" id={`${id}-error`}>
        {error ? (
          <span className="pt-field-error" data-testid={`${id}-error`}>
            {error}
          </span>
        ) : hint ? (
          <span style={{ fontSize: font.size.xs, color: colors.textMuted }}>{hint}</span>
        ) : null}
      </div>
    );
  };

  return (
    <div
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
      onClick={close}
    >
      <div
        role="dialog"
        className="pt-card-solid"
        aria-modal="true"
        aria-labelledby="create-user-title"
        data-testid="create-user-dialog"
        style={{
          width: '100%',
          maxWidth: '440px',
          maxHeight: 'calc(100vh - 2rem)',
          overflowY: 'auto',
          borderRadius: radius.xl,
          padding: space[6],
        }}
        onClick={(event) => event.stopPropagation()}
      >
        <h3 id="create-user-title" style={{ marginTop: 0, marginBottom: space[2], fontSize: font.size.lg, color: colors.textPrimary }}>
          Create user
        </h3>
        <p style={{ marginTop: 0, marginBottom: space[5], color: colors.textSecondary, fontSize: font.size.sm }}>
          The new user can log in with this email and initial password. Pangtao does not email it to them.
        </p>

        <form onSubmit={(event) => void submit(event)} noValidate>
          <div style={{ marginBottom: space[3] }}>
            <label htmlFor="create-user-email" style={labelStyle}>
              Email
            </label>
            <input
              {...fieldProps('email', 'create-user-email')}
              type="email"
              autoComplete="off"
              value={email}
              onChange={(event) => change('email', event.target.value)}
            />
            {errorSlot('email', 'create-user-email')}
          </div>

          <div style={{ marginBottom: space[3] }}>
            <label htmlFor="create-user-name" style={labelStyle}>
              Display name
            </label>
            <input
              {...fieldProps('displayName', 'create-user-name')}
              type="text"
              autoComplete="off"
              value={displayName}
              onChange={(event) => change('displayName', event.target.value)}
            />
            {errorSlot('displayName', 'create-user-name')}
          </div>

          <div style={{ marginBottom: space[4] }}>
            <label htmlFor="create-user-password" style={labelStyle}>
              Initial password
            </label>
            <div style={{ display: 'flex', gap: space[2] }}>
              <input
                {...fieldProps('password', 'create-user-password')}
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(event) => change('password', event.target.value)}
                style={{ flex: 1, minWidth: 0 }}
              />
              <button
                type="button"
                className="pt-btn-secondary"
                aria-pressed={showPassword}
                aria-controls="create-user-password"
                onClick={() => setShowPassword((previous) => !previous)}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            {errorSlot('password', 'create-user-password', '12 to 128 characters, not the same as the email.')}
          </div>

          {bannerError && (
            <div role="alert" className="pt-error-banner" style={{ marginBottom: space[4] }}>
              {bannerError}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: space[2] }}>
            <button
              type="button"
              onClick={close}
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
            <button type="submit" data-testid="create-user-submit" disabled={!isValid || isSaving} className="pt-btn-primary">
              {isSaving ? 'Creating…' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
