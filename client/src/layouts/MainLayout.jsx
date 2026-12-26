import { Toast } from '../components/common/Toast';
import { Footer } from '../components/navigation/Footer';
import { Navbar } from '../components/navigation/Navbar';

export function MainLayout({ children, hideAnnouncement = false }) {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {!hideAnnouncement && (
        <div className="bg-[var(--color-secondary)] px-4 py-2 text-center text-xs font-medium text-white dark:bg-[var(--bg-surface)] dark:text-[var(--text-secondary)] dark:border-b dark:border-[var(--border-default)]">
          Complimentary express shipping on orders over ₹1,999 • Use code{' '}
          <span className="font-mono-num font-semibold underline underline-offset-2">
            AURELIA10
          </span>{' '}
          for 10% off
        </div>
      )}

      <Navbar />

      <main className="flex-1">{children}</main>

      <Footer />
      <Toast />
    </div>
  );
}
