import { Link } from 'react-router-dom';
import { MoonIcon, SunIcon } from '../assets/icons/Icons';
import { useTheme } from '../context/ThemeContext';

export function AuthLayout({ children }) {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-5 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-primary)] text-sm font-bold text-white">
            A
          </span>
          <span className="text-base font-bold">Aurelia</span>
        </Link>

        <div className="flex items-center gap-3">
          <Link
            to="/shop"
            className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--color-primary)]"
          >
            Back to Store
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {theme === 'light' ? <MoonIcon className="h-4 w-4" /> : <SunIcon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-7 shadow-[var(--shadow-sm)] sm:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
