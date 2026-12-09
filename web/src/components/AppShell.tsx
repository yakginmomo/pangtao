import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Icon } from './Icon';

interface AppShellProps {
  children: React.ReactNode;
}

/** System-Level SDS §3 Navigation: the role-based menu. */
const NAV_LINKS: Record<'USER' | 'ADMIN', ReadonlyArray<{ to: string; label: string; testId: string }>> = {
  USER: [
    { to: '/', label: 'Dashboard', testId: 'nav-dashboard' },
    { to: '/accounts', label: 'Accounts', testId: 'nav-accounts' },
    { to: '/transactions', label: 'History', testId: 'nav-history' },
    { to: '/favorites', label: 'Favorites', testId: 'nav-favorites' },
    { to: '/summary', label: 'Summary', testId: 'nav-summary' },
    { to: '/reports', label: 'Reports', testId: 'nav-reports' },
    { to: '/loans', label: 'Loans', testId: 'nav-loans' },
  ],
  ADMIN: [{ to: '/admin/users', label: 'Users', testId: 'nav-users' }],
};

/**
 * The top bar and page frame. From 1100 px the links, the user and Log out share one row; below
 * that they move into a panel that the Menu button opens (global.css §4i). The panel closes
 * when a link is followed, on Escape (focus returns to the button) and on a click outside the bar.
 */
export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  // The menu belongs to the page it was opened on, so following a link (any navigation) closes it.
  const here = `${location.pathname}${location.search}`;
  const [openOn, setOpenOn] = useState<string | null>(null);
  const menuOpen = openOn === here;
  const closeMenu = () => setOpenOn(null);
  const headerRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenOn(null);
        toggleRef.current?.focus();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) setOpenOn(null);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [menuOpen]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const links = user ? NAV_LINKS[user.role] : [];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <a href="#main" className="pt-skip-link">
        Skip to content
      </a>
      <div className="pt-page-bg" aria-hidden="true">
        <div className="pt-page-orb-1" />
        <div className="pt-page-orb-2" />
      </div>
      {/* Full-width bar; its content shares <main>'s 1280 px column so the edges line up. */}
      <header ref={headerRef} className="pt-app-bar">
        <div className="pt-app-header">
          <div className="pt-app-brand">
            <img
              src="/logo/pangtao.svg"
              alt="Pangtao Logo"
              style={{ width: '24px', height: '24px', display: 'block', objectFit: 'contain' }}
            />
            <h1 style={{ margin: 0, lineHeight: 0 }}>
              {/* The wordmark is filled with currentColor, which an <img> cannot inherit, so the SVG
                  is used as a mask over the brand colour (179 × 46 viewBox → 86 × 22 px). */}
              <span
                role="img"
                aria-label="Pangtao"
                style={{
                  display: 'block',
                  width: '86px',
                  height: '22px',
                  backgroundColor: '#ffffff',
                  WebkitMaskImage: 'url(/logo/pangtao-wordmark.svg)',
                  maskImage: 'url(/logo/pangtao-wordmark.svg)',
                  WebkitMaskRepeat: 'no-repeat',
                  maskRepeat: 'no-repeat',
                  WebkitMaskSize: 'contain',
                  maskSize: 'contain',
                }}
              />
            </h1>
          </div>

          {user && (
            <>
              <button
                ref={toggleRef}
                type="button"
                className="pt-menu-toggle"
                data-testid="menu-toggle"
                aria-label="Menu"
                aria-expanded={menuOpen}
                aria-controls="app-menu"
                onClick={() => setOpenOn(menuOpen ? null : here)}
              >
                <span className="pt-menu-icon" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
              </button>

              <div id="app-menu" className="pt-app-menu" data-open={menuOpen ? 'true' : 'false'}>
                <nav aria-label="Main" className="pt-app-nav">
                  {links.map((link) => (
                    <NavLink key={link.to} to={link.to} end data-testid={link.testId} className="pt-nav-link" onClick={closeMenu}>
                      {link.label}
                    </NavLink>
                  ))}
                </nav>

                <div className="pt-app-user">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                    <span className="pt-app-user-name" title={user.displayName}>
                      {user.displayName}
                    </span>
                    <span className={`pt-role-badge pt-role-badge--${user.role.toLowerCase()}`}>{user.role}</span>
                  </div>
                  <button type="button" onClick={handleLogout} className="pt-logout-btn">
                    <Icon name="logout" size={1.125} />
                    Log out
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </header>

      <main
        id="main"
        tabIndex={-1}
        style={{ flex: 1, padding: '2rem', maxWidth: '1280px', margin: '0 auto', width: '100%', position: 'relative', zIndex: 1 }}
      >
        {children}
      </main>
    </div>
  );
};
