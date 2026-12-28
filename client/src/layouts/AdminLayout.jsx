import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  CloseIcon,
  MenuIcon,
  MoonIcon,
  PackageIcon,
  PlusIcon,
  SlidersIcon,
  SunIcon,
} from '../assets/icons/Icons';
import { Toast } from '../components/common/Toast';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const ADMIN_LINKS = [
  { to: '/admin', label: 'Overview', icon: SlidersIcon, end: true },
  { to: '/admin/products', label: 'Products', icon: PackageIcon, end: true },
  { to: '/admin/products/new', label: 'Add Product', icon: PlusIcon },
  { to: '/admin/categories', label: 'Categories', icon: PackageIcon },
  { to: '/admin/inventory', label: 'Inventory', icon: SlidersIcon },
  { to: '/admin/orders', label: 'Orders', icon: PackageIcon },
  { to: '/admin/payments', label: 'Payments', icon: SlidersIcon },
  { to: '/admin/reviews', label: 'Reviews', icon: PackageIcon },
  { to: '/admin/coupons', label: 'Coupons', icon: PlusIcon },
  { to: '/admin/reports', label: 'Reports', icon: PackageIcon },
];

export function AdminLayout({ title, children }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-[var(--border-default)] bg-[var(--bg-surface)] transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[var(--border-default)] px-5">
          <Link to="/admin" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-primary)] text-sm font-bold text-white">
              A
            </span>
            <div>
              <p className="text-sm font-bold text-[var(--text-primary)]">Aurelia Admin</p>
              <p className="text-[11px] text-[var(--text-muted)]">Dashboard &amp; Analytics</p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="rounded p-1 text-[var(--text-muted)] lg:hidden cursor-pointer"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Admin navigation" className="space-y-1 p-4">
          {ADMIN_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-[var(--radius-sm)] px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="mt-auto border-t border-[var(--border-default)] p-4 space-y-2">
          <Link
            to="/"
            className="block rounded-[var(--radius-sm)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            ← View Storefront
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="block w-full rounded-[var(--radius-sm)] px-3 py-2 text-left text-xs font-medium text-[var(--color-danger)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[var(--border-default)] bg-[var(--bg-surface)] px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] lg:hidden cursor-pointer"
            >
              <MenuIcon className="h-5 w-5" />
            </button>
            <h1 className="text-base font-semibold text-[var(--text-primary)] sm:text-lg">
              {title}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {theme === 'light' ? <MoonIcon className="h-4 w-4" /> : <SunIcon className="h-4 w-4" />}
            </button>
            <div className="hidden text-right sm:block">
              <p className="text-xs font-semibold text-[var(--text-primary)]">{user?.name}</p>
              <p className="text-[11px] text-[var(--text-muted)]">{user?.role}</p>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      <Toast />
    </div>
  );
}
