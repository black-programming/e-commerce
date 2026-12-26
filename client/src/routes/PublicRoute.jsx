import { Navigate, useLocation } from 'react-router-dom';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { useAuth } from '../context/AuthContext';

export function PublicRoute({ children }) {
  const { isAuthenticated, isAdmin, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)]">
        <LoadingSpinner size="lg" label="Loading..." />
      </div>
    );
  }

  if (isAuthenticated) {
    const defaultTarget = isAdmin ? '/admin/products' : '/account';
    const redirectTo = location.state?.from?.pathname || defaultTarget;
    return <Navigate to={redirectTo} replace />;
  }

  return children;
}
