import { NavLink, useNavigate } from 'react-router-dom';
import { HeartIcon, MapPinIcon, PackageIcon, UserIcon } from '../../assets/icons/Icons';
import { Breadcrumb } from '../../components/common/Breadcrumb';
import { useAuth } from '../../context/AuthContext';
import { MainLayout } from '../../layouts/MainLayout';

const NAV_ITEMS = [
  { to: '/account', label: 'Profile Overview', icon: UserIcon, end: true },
  { to: '/account/orders', label: 'Order History', icon: PackageIcon },
  { to: '/account/wishlist', label: 'Wishlist', icon: HeartIcon },
  { to: '/account/addresses', label: 'Addresses', icon: MapPinIcon },
];

export function AccountShell({ title, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const initials = (user?.name || 'U')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <MainLayout>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Breadcrumb
          items={[{ label: 'Home', to: '/' }, { label: 'Account', to: '/account' }, { label: title }]}
        />

        <div className="grid gap-8 lg:grid-cols-4">
          <aside className="h-fit rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5">
            <div className="mb-5 flex items-center gap-3 border-b border-[var(--border-default)] pb-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--color-primary-soft)] text-sm font-bold text-[var(--color-primary)]">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                  {user?.name}
                </p>
                <p className="truncate text-xs text-[var(--text-muted)]">{user?.email}</p>
              </div>
            </div>

            <nav aria-label="Account navigation" className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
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

            <div className="mt-4 border-t border-[var(--border-default)] pt-4">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full rounded-[var(--radius-sm)] px-3 py-2 text-left text-sm font-medium text-[var(--color-danger)] transition hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </aside>

          <div className="lg:col-span-3">{children}</div>
        </div>
      </div>
    </MainLayout>
  );
}
