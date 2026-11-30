import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { InnovatorLayout } from '@/components/layout/innovator/InnovatorLayout';
import { Spinner } from '@/components/ui/Spinner';
import { useSite } from '@/context/SiteContext';
import { MaintenanceNotice } from './MaintenanceNotice';

const ComingSoon = lazy(() => import('./ComingSoon'));
const NotificationsPage = lazy(() => import('@/pages/NotificationsPage'));
const IdeasPage = lazy(() => import('@/pages/innovator/IdeasPage'));
const CollaborationsPage = lazy(() => import('@/pages/innovator/CollaborationsPage'));
const ConversationsPage = lazy(() => import('@/pages/innovator/ConversationsPage'));
const InnovatorSettingsPage = lazy(() => import('@/pages/innovator/SettingsPage'));

function PageFallback() {
  return (
    <div className="flex items-center justify-center py-16">
      <Spinner />
    </div>
  );
}

function Page({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<PageFallback />}>{children}</Suspense>;
}

export default function InnovatorApp() {
  const { settings } = useSite();

  if (settings?.portalMaintenanceMode) {
    return <MaintenanceNotice scope="portal" />;
  }

  return (
    <Routes>
      <Route
        element={
          <ProtectedRoute>
            <InnovatorLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Page><ComingSoon /></Page>} />
        <Route path="innovations" element={<Page><ComingSoon /></Page>} />
        <Route path="innovations/new" element={<Page><ComingSoon /></Page>} />
        <Route path="innovations/:id" element={<Page><ComingSoon /></Page>} />
        <Route path="ideas" element={<Page><IdeasPage /></Page>} />
        <Route path="collaborations" element={<Page><CollaborationsPage /></Page>} />
        <Route path="conversations" element={<Page><ConversationsPage /></Page>} />
        <Route path="conversations/:id" element={<Page><ConversationsPage /></Page>} />
        <Route path="notifications" element={<Page><NotificationsPage /></Page>} />
        <Route path="profile" element={<Page><ComingSoon /></Page>} />
        <Route path="settings" element={<Page><InnovatorSettingsPage /></Page>} />
        <Route path="*" element={<Page><ComingSoon /></Page>} />
      </Route>
    </Routes>
  );
}
