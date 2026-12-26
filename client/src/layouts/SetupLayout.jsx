import { useAppContext } from '../context/AppContext';

export function SetupLayout({ children }) {
  const { appName, theme, toggleTheme } = useAppContext();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-sm font-bold text-white dark:bg-white dark:text-slate-900">
              EC
            </div>
            <div>
              <p className="text-sm font-semibold tracking-tight">{appName}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Phase 2 — Environment &amp; Setup Verification
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">{children}</main>

      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        React + Vite + Tailwind CSS • Express.js + Prisma ORM + PostgreSQL
      </footer>
    </div>
  );
}
