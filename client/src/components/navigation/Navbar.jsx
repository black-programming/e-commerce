import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ChevronDownIcon,
  CloseIcon,
  HeartIcon,
  MenuIcon,
  MoonIcon,
  SearchIcon,
  ShoppingBagIcon,
  SunIcon,
  UserIcon,
} from '../../assets/icons/Icons';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useStore } from '../../context/StoreContext';
import { useTheme } from '../../context/ThemeContext';
import { useDebounce } from '../../hooks/useDebounce';
import { getCategories } from '../../services/categoryService';
import { searchProducts } from '../../services/productService';
import { formatPrice } from '../../utils/formatters';
import { adaptProduct } from '../../utils/productAdapter';
import { SearchBar } from '../common/SearchBar';
import { Dropdown } from '../ui/Dropdown';
import { NotificationBell } from './NotificationBell';

export function Navbar() {
  const { theme, toggleTheme } = useTheme();
  const { user, isAuthenticated, logout } = useAuth();
  const { totalQuantity } = useCart();
  const { wishlistIds } = useStore();
  const [categories, setCategories] = useState([]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const debouncedQuery = useDebounce(searchQuery, 300);
  const navigate = useNavigate();

  useEffect(() => {
    getCategories()
      .then((res) => setCategories(res.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (!searchOpen || trimmed.length < 2) {
      setSuggestions([]);
      return;
    }
    searchProducts(trimmed, { limit: 5 })
      .then((res) => setSuggestions((res.data || []).map(adaptProduct)))
      .catch(() => setSuggestions([]));
  }, [debouncedQuery, searchOpen]);

  const handleSearch = (query) => {
    const trimmed = query.trim();
    navigate(trimmed ? `/shop?q=${encodeURIComponent(trimmed)}` : '/shop');
    setSearchOpen(false);
    setMobileOpen(false);
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors ${
      isActive
        ? 'text-[var(--color-primary)]'
        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-default)] bg-[var(--bg-surface)]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-primary)] text-sm font-bold text-white">
            A
          </span>
          <span className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
            Aurelia
          </span>
        </Link>

        {/* Desktop Nav Links */}
        <nav aria-label="Primary" className="hidden items-center gap-7 md:flex">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/shop" className={navLinkClass}>
            Shop
          </NavLink>

          <Dropdown
            trigger={
              <button
                type="button"
                className="inline-flex items-center gap-1 text-sm font-medium text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] cursor-pointer"
              >
                <span>Categories</span>
                <ChevronDownIcon className="h-4 w-4" />
              </button>
            }
          >
            <div className="py-1">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/category/${cat.slug}`}
                  className="flex items-center justify-between rounded-[var(--radius-sm)] px-3 py-2 text-sm text-[var(--text-secondary)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                >
                  <span>{cat.name}</span>
                  <span className="font-mono-num text-xs text-[var(--text-muted)]">
                    {cat._count?.products ?? 0}
                  </span>
                </Link>
              ))}
            </div>
          </Dropdown>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-label="Toggle search"
            className="hidden h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-secondary)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] sm:inline-flex cursor-pointer"
          >
            <SearchIcon className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-secondary)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {theme === 'light' ? (
              <MoonIcon className="h-5 w-5" />
            ) : (
              <SunIcon className="h-5 w-5" />
            )}
          </button>

          <NotificationBell />

          <Link
            to="/account/wishlist"
            aria-label={`Wishlist (${wishlistIds.length} items)`}
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-secondary)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <HeartIcon className="h-5 w-5" />
            {wishlistIds.length > 0 && (
              <span className="font-mono-num absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-primary)] px-1 text-[10px] font-bold text-white">
                {wishlistIds.length}
              </span>
            )}
          </Link>

          <Link
            to="/cart"
            aria-label={`Shopping cart (${totalQuantity} items)`}
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-secondary)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <ShoppingBagIcon className="h-5 w-5" />
            <span className="font-mono-num absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-primary)] px-1 text-[10px] font-bold text-white">
              {totalQuantity}
            </span>
          </Link>

          <Dropdown
            align="right"
            trigger={
              <button
                type="button"
                aria-label="Account menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-secondary)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <UserIcon className="h-5 w-5" />
              </button>
            }
          >
            <div className="py-1 text-sm">
              {isAuthenticated ? (
                <>
                  <div className="px-3 py-2 border-b border-[var(--border-default)] mb-1">
                    <p className="font-semibold text-[var(--text-primary)] truncate">{user?.name}</p>
                    <p className="text-xs text-[var(--text-muted)] truncate">{user?.email}</p>
                  </div>
                  {user?.role === 'ADMIN' && (
                    <Link
                      to="/admin"
                      className="block rounded-[var(--radius-sm)] px-3 py-2 font-medium text-[var(--color-primary)] hover:bg-[var(--bg-subtle)]"
                    >
                      Admin Dashboard
                    </Link>
                  )}
                  <Link
                    to="/account"
                    className="block rounded-[var(--radius-sm)] px-3 py-2 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                  >
                    Profile Overview
                  </Link>
                  <Link
                    to="/account/orders"
                    className="block rounded-[var(--radius-sm)] px-3 py-2 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                  >
                    Order History
                  </Link>
                  <Link
                    to="/account/addresses"
                    className="block rounded-[var(--radius-sm)] px-3 py-2 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                  >
                    Saved Addresses
                  </Link>
                  <div className="my-1 border-t border-[var(--border-default)]" />
                  <button
                    type="button"
                    onClick={async () => {
                      await logout();
                      navigate('/login');
                    }}
                    className="block w-full text-left rounded-[var(--radius-sm)] px-3 py-2 font-medium text-[var(--color-danger)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="block rounded-[var(--radius-sm)] px-3 py-2 font-medium text-[var(--color-primary)] hover:bg-[var(--bg-subtle)]"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    className="block rounded-[var(--radius-sm)] px-3 py-2 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                  >
                    Create Account
                  </Link>
                </>
              )}
            </div>
          </Dropdown>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-secondary)] transition hover:bg-[var(--bg-subtle)] md:hidden cursor-pointer"
          >
            {mobileOpen ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Expandable Desktop Search Bar */}
      {searchOpen && (
        <div className="hidden border-t border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-3 sm:block">
          <div className="relative mx-auto max-w-2xl">
            <SearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              onSubmit={handleSearch}
              placeholder="Search headphones, keyboards, backpacks..."
            />
            {suggestions.length > 0 && (
              <div className="mt-2 divide-y divide-[var(--border-default)] rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-[var(--shadow-md)]">
                {suggestions.map((item) => (
                  <Link
                    key={item.id}
                    to={`/product/${item.id}`}
                    onClick={() => {
                      setSearchOpen(false);
                      setSuggestions([]);
                    }}
                    className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm hover:bg-[var(--bg-subtle)]"
                  >
                    <span className="truncate font-medium text-[var(--text-primary)]">
                      {item.title}
                    </span>
                    <span className="font-mono-num shrink-0 text-xs font-semibold text-[var(--color-primary)]">
                      {formatPrice(item.price)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Drawer Menu */}
      {mobileOpen && (
        <div className="border-t border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-4 md:hidden">
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            onSubmit={handleSearch}
            className="mb-4"
          />
          <nav aria-label="Mobile" className="space-y-1">
            <NavLink
              to="/"
              end
              onClick={() => setMobileOpen(false)}
              className="block rounded-[var(--radius-sm)] px-3 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              Home
            </NavLink>
            <NavLink
              to="/shop"
              onClick={() => setMobileOpen(false)}
              className="block rounded-[var(--radius-sm)] px-3 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              Shop All
            </NavLink>

            <p className="px-3 pt-3 pb-1 text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
              Categories
            </p>
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/category/${cat.slug}`}
                onClick={() => setMobileOpen(false)}
                className="block rounded-[var(--radius-sm)] px-3 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              >
                {cat.name}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
