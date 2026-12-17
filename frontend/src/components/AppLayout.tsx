import type { ReactNode } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { hasRole } from '../lib/roles';
import { smallSecondaryButtonClass } from '../ui';
import { ThemeToggle } from './ThemeToggle';

function navClass({ isActive }: { isActive: boolean }) {
  return `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold no-underline transition ${
    isActive ? 'bg-red-50 text-red-600' : 'text-slate-700 hover:bg-slate-100'
  }`;
}

function NavIcon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function AppLayout() {
  const { user, logout } = useAuth();
  const isAdmin = hasRole(user, 'admin');
  const isSeller = hasRole(user, 'seller');
  const isUser = hasRole(user, 'user');
  const isRider = hasRole(user, 'rider');

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5 sm:gap-x-6 sm:px-6">
          <Link
            to="/"
            className="text-sm font-bold tracking-[0.08em] text-red-600 no-underline uppercase"
          >
            Food Delivery
          </Link>
          <nav className="order-3 -mx-1 flex w-full gap-1 overflow-x-auto px-1 sm:order-none sm:mx-0 sm:w-auto sm:flex-1 sm:flex-wrap sm:overflow-visible sm:px-0">
            {isUser && (
              <>
                <NavLink to="/" end className={navClass}>
                  <NavIcon>
                    <path d="M3 10.5 12 3l9 7.5" />
                    <path d="M5 9.5V21h14V9.5" />
                  </NavIcon>
                  Home
                </NavLink>
                <NavLink to="/cart" className={navClass}>
                  <NavIcon>
                    <circle cx="9" cy="20" r="1.5" />
                    <circle cx="18" cy="20" r="1.5" />
                    <path d="M2 3h3l2.4 12h11.2l2-8H6" />
                  </NavIcon>
                  Cart
                </NavLink>
                <NavLink to="/orders" className={navClass}>
                  <NavIcon>
                    <path d="M6 3h12v18l-3-2-3 2-3-2-3 2Z" />
                    <path d="M9 8h6M9 12h6" />
                  </NavIcon>
                  Orders
                </NavLink>
                <NavLink to="/addresses" className={navClass}>
                  <NavIcon>
                    <path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z" />
                    <circle cx="12" cy="10" r="2.5" />
                  </NavIcon>
                  Addresses
                </NavLink>
              </>
            )}
            {isSeller && (
              <>
                <NavLink to="/seller" end className={navClass}>
                  <NavIcon>
                    <path d="M3 9 4.5 4h15L21 9" />
                    <path d="M4 9v11h16V9" />
                    <path d="M9 20v-6h6v6" />
                  </NavIcon>
                  My restaurant
                </NavLink>
                <NavLink to="/seller/orders" className={navClass}>
                  <NavIcon>
                    <path d="M6 3h12v18l-3-2-3 2-3-2-3 2Z" />
                    <path d="M9 8h6M9 12h6" />
                  </NavIcon>
                  Orders
                </NavLink>
              </>
            )}
            {isAdmin && (
              <NavLink to="/admin" className={navClass}>
                <NavIcon>
                  <path d="M12 3 5 6v6c0 4.2 2.9 7.7 7 9 4.1-1.3 7-4.8 7-9V6l-7-3Z" />
                  <path d="m9 12 2 2 4-4" />
                </NavIcon>
                Admin
              </NavLink>
            )}
            {isRider && (
              <NavLink to="/rider" className={navClass}>
                <NavIcon>
                  <circle cx="5.5" cy="17.5" r="2.5" />
                  <circle cx="18.5" cy="17.5" r="2.5" />
                  <path d="M5.5 17.5 9 11h5l2.5 6.5M9 11 8 8h3M14 11l4.5 6.5" />
                </NavIcon>
                Deliveries
              </NavLink>
            )}
          </nav>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <ThemeToggle />
            <NavLink
              to="/me"
              className={({ isActive }) =>
                `flex h-9 w-9 items-center justify-center rounded-full transition ${
                  isActive ? 'bg-red-50 text-red-600' : 'text-slate-600 hover:bg-slate-100'
                }`
              }
              aria-label="Account"
              title="Account"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M4 20c0-4 3.6-6 8-6s8 2 8 6" />
              </svg>
            </NavLink>
            <button
              type="button"
              className={smallSecondaryButtonClass}
              onClick={() => void logout()}
            >
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 pb-12 sm:px-6">
        <Outlet />
      </main>
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-5 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span className="font-bold tracking-[0.08em] text-red-600 uppercase">
            Food Delivery
          </span>
          <span>© {new Date().getFullYear()} Food Delivery. All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
}
