import { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Spinner } from '@/components/ui/Spinner';

interface ProtectedRouteProps {
  children: ReactNode;
  requireRole?: 'admin';
}

export function ProtectedRoute({ children, requireRole }: ProtectedRouteProps) {
  const { status, isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-gray-950">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!isAuthenticated) {
    const loginPath = requireRole === 'admin' ? '/admin/login' : '/login';
    return <Navigate to={loginPath} replace state={{ from: location.pathname }} />;
  }

  if (status === 'pending') {
    return <Navigate to="/pending-approval" replace />;
  }

  if (requireRole === 'admin' && !isAdmin) {
    return <Navigate to="/portal" replace />;
  }

  return <>{children}</>;
}