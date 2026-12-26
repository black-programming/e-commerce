import { Navigate, useLocation } from 'react-router-dom';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { ForbiddenPage } from '../pages/NotFound/ForbiddenPage';

export function CustomerRoute({ children }) {
  const { isAuthenticated, isCustomer, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)]">
        <LoadingSpinner size="lg" label="Verifying access..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!isCustomer) {
    return <ForbiddenPage />;
  }

  return children;
}
