import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { MainLayout } from '../../layouts/MainLayout';

export function NotFoundPage() {
  return (
    <MainLayout hideAnnouncement>
      <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-24 text-center">
        <p className="font-mono-num text-sm font-semibold text-[var(--color-primary)]">404</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          Page not found
        </h1>
        <p className="mt-3 text-sm text-[var(--text-secondary)]">
          The page you are looking for might have been moved or doesn&apos;t exist.
        </p>
        <div className="mt-7 flex gap-3">
          <Link to="/">
            <Button>Back to Home</Button>
          </Link>
          <Link to="/shop">
            <Button variant="outline">Browse Shop</Button>
          </Link>
        </div>
      </div>
    </MainLayout>
  );
}
