import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AdminLayout } from '@/components/layout/admin/AdminLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { Spinner } from '@/components/ui/Spinner';

const LoginPage = lazy(() => import('@/pages/auth/AdminLoginPage'));
const DashboardPage = lazy(() => import('@/pages/admin/DashboardPage'));
const UsersListPage = lazy(() => import('@/pages/admin/UsersListPage'));
const UserDetailPage = lazy(() => import('@/pages/admin/UserDetailPage'));
const InnovationsListPage = lazy(() => import('@/pages/admin/InnovationsListPage'));
const InnovationDetailPage = lazy(() => import('@/pages/admin/InnovationDetailPage'));
const IdeasListPage = lazy(() => import('@/pages/admin/IdeasListPage'));
const IdeaDetailPage = lazy(() => import('@/pages/admin/IdeaDetailPage'));
const FieldsPage = lazy(() => import('@/pages/admin/FieldsPage'));
const LegalListPage = lazy(() => import('@/pages/admin/LegalListPage'));
const LegalEditPage = lazy(() => import('@/pages/admin/LegalEditPage'));
const SettingsPage = lazy(() => import('@/pages/admin/SettingsPage'));
const BackupsPage = lazy(() => import('@/pages/admin/BackupsPage'));
const ConversationsPage = lazy(() => import('@/pages/admin/ConversationsPage'));
const NotificationsPage = lazy(() => import('@/pages/NotificationsPage'));
const HealthPage = lazy(() => import('@/pages/admin/HealthPage'));

function PageFallback() {
  return (
    <div className="flex items-center justify-center py-16">
      <Spinner />
    </div>
  );
}

export default function AdminApp() {
  return (
    <Routes>
      <Route
        path="login"
        element={
          <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><Spinner size="lg" /></div>}>
            <LoginPage />
          </Suspense>
        }
      />
      <Route
        element={
          <ProtectedRoute requireRole="admin">
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route
          index
          element={
            <Suspense fallback={<PageFallback />}>
              <DashboardPage />
            </Suspense>
          }
        />
        <Route
          path="users"
          element={
            <Suspense fallback={<PageFallback />}>
              <UsersListPage />
            </Suspense>
          }
        />
        <Route
          path="users/:id"
          element={
            <Suspense fallback={<PageFallback />}>
              <UserDetailPage />
            </Suspense>
          }
        />
        <Route
          path="innovations"
          element={
            <Suspense fallback={<PageFallback />}>
              <InnovationsListPage />
            </Suspense>
          }
        />
        <Route
          path="innovations/:id"
          element={
            <Suspense fallback={<PageFallback />}>
              <InnovationDetailPage />
            </Suspense>
          }
        />
        <Route
          path="ideas"
          element={
            <Suspense fallback={<PageFallback />}>
              <IdeasListPage />
            </Suspense>
          }
        />
        <Route
          path="ideas/:id"
          element={
            <Suspense fallback={<PageFallback />}>
              <IdeaDetailPage />
            </Suspense>
          }
        />
        <Route
          path="fields"
          element={
            <Suspense fallback={<PageFallback />}>
              <FieldsPage />
            </Suspense>
          }
        />
        <Route
          path="legal"
          element={
            <Suspense fallback={<PageFallback />}>
              <LegalListPage />
            </Suspense>
          }
        />
        <Route
          path="legal/new"
          element={
            <Suspense fallback={<PageFallback />}>
              <LegalEditPage />
            </Suspense>
          }
        />
        <Route
          path="legal/:id"
          element={
            <Suspense fallback={<PageFallback />}>
              <LegalEditPage />
            </Suspense>
          }
        />
        <Route
          path="settings"
          element={
            <Suspense fallback={<PageFallback />}>
              <SettingsPage />
            </Suspense>
          }
        />
        <Route
          path="backups"
          element={
            <Suspense fallback={<PageFallback />}>
              <BackupsPage />
            </Suspense>
          }
        />
        <Route
          path="conversations"
          element={
            <Suspense fallback={<PageFallback />}>
              <ConversationsPage />
            </Suspense>
          }
        />
        <Route
          path="notifications"
          element={
            <Suspense fallback={<PageFallback />}>
              <NotificationsPage />
            </Suspense>
          }
        />
        <Route
          path="health"
          element={
            <Suspense fallback={<PageFallback />}>
              <HealthPage />
            </Suspense>
          }
        />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
    </Routes>
  );
}