import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useNavigation } from '../hooks/useBookings';

export function Navbar() {
  const { user, isAuthenticated, isOwner, logout } = useAuth();
  const { route, navigate } = useNavigation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (action: () => void) => {
    action();
    setMobileOpen(false);
  };

  const navLinkClass = (active: boolean) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 pb-0.5 ${
      active
        ? 'text-[#0F172A] border-b-2 border-[#1D4ED8]'
        : 'text-slate-600 hover:text-[#0F172A]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-[#F8F9FA]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-6">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleNav(() => navigate({ page: 'home' }));
          }}
          className="font-display text-xl font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8]"
        >
          EasyRent
        </a>

        {/* Zone 2: 4 concise single-line text navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7"
        >
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              handleNav(() => navigate({ page: 'home' }));
            }}
            className={navLinkClass(route.page === 'home')}
          >
            Home
          </a>
          <a
            href="/fleet"
            onClick={(e) => {
              e.preventDefault();
              handleNav(() => navigate({ page: 'fleet', category: 'all' }));
            }}
            className={navLinkClass(route.page === 'fleet' || route.page === 'vehicle')}
          >
            Browse Fleet
          </a>
          {isOwner ? (
            <a
              href="/owner"
              onClick={(e) => {
                e.preventDefault();
                handleNav(() => navigate({ page: 'owner' }));
              }}
              className={navLinkClass(route.page === 'owner')}
            >
              Owner Dashboard
            </a>
          ) : (
            <a
              href="/bookings"
              onClick={(e) => {
                e.preventDefault();
                if (isAuthenticated) {
                  handleNav(() => navigate({ page: 'bookings' }));
                } else {
                  handleNav(() =>
                    navigate({ page: 'auth', mode: 'register', presetRole: 'client' })
                  );
                }
              }}
              className={navLinkClass(route.page === 'bookings')}
            >
              My Bookings
            </a>
          )}
          {!isAuthenticated ? (
            <a
              href="/auth"
              onClick={(e) => {
                e.preventDefault();
                handleNav(() =>
                  navigate({ page: 'auth', mode: 'register', presetRole: 'owner' })
                );
              }}
              className={navLinkClass(route.page === 'auth')}
            >
              List a Vehicle
            </a>
          ) : (
            <span className="text-sm text-slate-500 whitespace-nowrap shrink-0">
              {user?.full_name} · {isOwner ? 'Car Owner' : 'Client'}
            </span>
          )}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {isAuthenticated ? (
            <button
              type="button"
              onClick={() => {
                logout();
                handleNav(() => navigate({ page: 'home' }));
              }}
              className="hidden md:inline-flex min-h-[40px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-[#0F172A] transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
            >
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleNav(() => navigate({ page: 'auth', mode: 'login' }))}
              className="hidden md:inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 md:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-slate-200 bg-white px-6 py-4 md:hidden"
        >
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => handleNav(() => navigate({ page: 'home' }))}
              className="min-h-[44px] text-left text-sm font-medium text-[#0F172A]"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => handleNav(() => navigate({ page: 'fleet', category: 'all' }))}
              className="min-h-[44px] text-left text-sm font-medium text-[#0F172A]"
            >
              Browse Fleet
            </button>
            {isOwner ? (
              <button
                type="button"
                onClick={() => handleNav(() => navigate({ page: 'owner' }))}
                className="min-h-[44px] text-left text-sm font-medium text-[#0F172A]"
              >
                Owner Dashboard
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  handleNav(() =>
                    isAuthenticated
                      ? navigate({ page: 'bookings' })
                      : navigate({ page: 'auth', mode: 'register', presetRole: 'client' })
                  )
                }
                className="min-h-[44px] text-left text-sm font-medium text-[#0F172A]"
              >
                My Bookings
              </button>
            )}
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => {
                  logout();
                  handleNav(() => navigate({ page: 'home' }));
                }}
                className="mt-2 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-[#0F172A]"
              >
                Sign Out ({user?.full_name})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleNav(() => navigate({ page: 'auth', mode: 'login' }))}
                className="mt-2 min-h-[44px] w-full rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white"
              >
                Sign In / Create Account
              </button>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
