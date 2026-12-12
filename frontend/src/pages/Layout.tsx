import { useState } from 'react';
import { LayoutDashboard, LogOut, Menu, Ticket, User as UserIcon, X } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Button } from '../design-system/Button';
import { useAuth } from '../features/auth/useAuth';

export function Layout() {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors ${
      isActive
        ? 'text-[var(--accent)]'
        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
    }`;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link
            to="/"
            className="flex items-baseline gap-2.5 focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          >
            <span className="font-display text-3xl tracking-tight text-[var(--text-primary)]">
              Venuro
            </span>
            <span className="hidden text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--text-muted)] sm:inline">
              Box Office
            </span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-6 md:flex">
            <NavLink to="/" end className={navLinkClass}>
              Discover
            </NavLink>

            {user && (
              <NavLink to="/bookings" className={navLinkClass}>
                <span className="inline-flex items-center gap-1.5">
                  <Ticket className="h-4 w-4" aria-hidden="true" />
                  My Bookings
                </span>
              </NavLink>
            )}

            {user?.role === 'ADMIN' && (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'border-[var(--text-primary)] bg-[var(--text-primary)] text-white'
                      : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                  }`
                }
              >
                <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
                Dashboard
              </NavLink>
            )}

            <div className="h-4 w-px bg-[var(--border-subtle)]" aria-hidden="true" />

            {user ? (
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
                  <UserIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  {user.name}
                </span>
                <Button variant="ghost" size="sm" onClick={() => void logout()}>
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign out
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="rounded-md px-3 py-1.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="rounded-md bg-[var(--accent)] px-3.5 py-1.5 text-sm font-medium text-white hover:bg-[var(--accent-hover)]"
                >
                  Create account
                </Link>
              </div>
            )}
          </nav>

          <button
            type="button"
            className="rounded-md p-2 text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] md:hidden"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <nav
            aria-label="Mobile navigation"
            className="space-y-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-4 md:hidden"
          >
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="block py-1 text-sm font-medium text-[var(--text-primary)]"
            >
              Discover Events
            </Link>
            {user && (
              <Link
                to="/bookings"
                onClick={() => setMobileOpen(false)}
                className="block py-1 text-sm font-medium text-[var(--text-primary)]"
              >
                My Bookings
              </Link>
            )}
            {user?.role === 'ADMIN' && (
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center gap-2 rounded-md border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-2 text-sm font-semibold text-[var(--text-primary)]"
              >
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                Dashboard
              </Link>
            )}
            <div className="border-t border-[var(--border-subtle)] pt-3">
              {user ? (
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--text-secondary)]">{user.name}</span>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setMobileOpen(false);
                      void logout();
                    }}
                  >
                    Sign out
                  </Button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 rounded-md border border-[var(--border-strong)] py-2 text-center text-sm font-medium"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 rounded-md bg-[var(--accent)] py-2 text-center text-sm font-medium text-white"
                  >
                    Create account
                  </Link>
                </div>
              )}
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center sm:px-6">
          <p>
            <strong className="font-display text-base font-normal text-[var(--text-primary)]">
              Venuro
            </strong>{' '}
            — Transactional Event Ticketing &amp; Box Office
          </p>
          <p>Times displayed in your local timezone · Prices guaranteed at checkout</p>
        </div>
      </footer>
    </div>
  );
}
