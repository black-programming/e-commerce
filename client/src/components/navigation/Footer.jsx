import { Link } from 'react-router-dom';
import { CATEGORIES } from '../../utils/mockData';

export function Footer() {
  return (
    <footer className="mt-20 border-t border-[var(--border-default)] bg-[var(--bg-surface)]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link to="/" className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-primary)] text-sm font-bold text-white">
                A
              </span>
              <span className="text-base font-bold text-[var(--text-primary)]">Aurelia Store</span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
              Thoughtfully engineered electronics, workspace essentials, and everyday carry built
              for modern living.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-[var(--text-primary)] uppercase">
              Shop
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[var(--text-secondary)]">
              <li>
                <Link to="/shop" className="hover:text-[var(--color-primary)]">
                  All Products
                </Link>
              </li>
              {CATEGORIES.slice(0, 4).map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/category/${cat.slug}`}
                    className="hover:text-[var(--color-primary)]"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-[var(--text-primary)] uppercase">
              Account
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[var(--text-secondary)]">
              <li>
                <Link to="/account" className="hover:text-[var(--color-primary)]">
                  Profile Overview
                </Link>
              </li>
              <li>
                <Link to="/account/orders" className="hover:text-[var(--color-primary)]">
                  Order History
                </Link>
              </li>
              <li>
                <Link to="/account/wishlist" className="hover:text-[var(--color-primary)]">
                  Saved Wishlist
                </Link>
              </li>
              <li>
                <Link to="/account/addresses" className="hover:text-[var(--color-primary)]">
                  Addresses
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-[var(--text-primary)] uppercase">
              Customer Care
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[var(--text-secondary)]">
              <li>Free Shipping above ₹1,999</li>
              <li>30-Day Hassle-Free Returns</li>
              <li>2-Year Warranty Coverage</li>
              <li>Support: Mon–Sat, 9 AM – 7 PM IST</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-[var(--border-default)] pt-8 text-xs text-[var(--text-muted)] sm:flex-row">
          <p>© {new Date().getFullYear()} Aurelia Store. All rights reserved.</p>
          <p>Secure Checkout • UPI • Cards • NetBanking</p>
        </div>
      </div>
    </footer>
  );
}
