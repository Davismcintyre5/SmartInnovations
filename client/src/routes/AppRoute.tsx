import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Spinner } from '@/components/ui/Spinner';

const PublicApp = lazy(() => import('./PublicApp'));
const InnovatorApp = lazy(() => import('./InnovatorApp'));
const AdminApp = lazy(() => import('./AdminApp'));

function AppFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-gray-950">
      <Spinner size="lg" />
    </div>
  );
}

export default function AppRoute() {
  return (
    <Routes>
      <Route
        path="/admin/*"
        element={
          <Suspense fallback={<AppFallback />}>
            <AdminApp />
          </Suspense>
        }
      />
      <Route
        path="/portal/*"
        element={
          <Suspense fallback={<AppFallback />}>
            <InnovatorApp />
          </Suspense>
        }
      />
      <Route
        path="/*"
        element={
          <Suspense fallback={<AppFallback />}>
            <PublicApp />
          </Suspense>
        }
      />
    </Routes>
  );
}