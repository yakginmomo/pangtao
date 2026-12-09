import React from 'react';
import { AppShell } from '../components/AppShell';
import { Icon } from '../components/Icon';
import { useNavigate } from 'react-router-dom';
import { colors, font, space } from '../styles/theme';

/** System-Level SDS §3: the wrong role sees Not permitted, in the app's own colours (no status code). */
export const NotPermittedPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <AppShell>
      <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
        <h2 style={{ fontSize: font.size['2xl'], fontWeight: font.weight.semibold, color: colors.textPrimary, marginBottom: space[3] }}>
          Not permitted
        </h2>
        <p style={{ color: colors.textSecondary, fontSize: font.size.base, marginTop: 0, marginBottom: space[6] }}>
          Your account does not have access to this page.
        </p>
        <button onClick={() => navigate('/')} className="pt-btn-primary">
          <Icon name="home" size={1.125} />
          Return to Dashboard
        </button>
      </div>
    </AppShell>
  );
};
