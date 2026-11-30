import { lazy, Suspense } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { PublicLayout } from '@/components/layout/public/PublicLayout';
import { Spinner } from '@/components/ui/Spinner';
import { useSite } from '@/context/SiteContext';
import { MaintenanceNotice } from './MaintenanceNotice';

const ComingSoon = lazy(() => import('./ComingSoon'));
const HomePage = lazy(() => import('@/pages/HomePage'));
const InnovationsPage = lazy(() => import('@/pages/public/InnovationsPage'));
const InnovationDetailPage = lazy(() => import('@/pages/public/InnovationDetailPage'));
const InnovatorProfilePage = lazy(() => import('@/pages/public/InnovatorProfilePage'));
const IdeasPage = lazy(() => import('@/pages/public/IdeasPage'));
const IdeaDetailPage = lazy(() => import('@/pages/public/IdeaDetailPage'));
const AboutPage = lazy(() => import('@/pages/public/AboutPage'));
const LegalDocumentRoute = lazy(() => import('@/pages/public/LegalDocumentRoute'));
const LoginPage = lazy(() => import('@/pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('@/pages/auth/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('@/pages/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('@/pages/auth/ResetPasswordPage'));
const VerifyEmailPage = lazy(() => import('@/pages/auth/VerifyEmailPage'));
const PendingApprovalPage = lazy(() => import('@/pages/auth/PendingApprovalPage'));
const AUTH_ROUTES = new Set([
  '/login',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/pending-approval',
]);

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

export default function PublicApp() {
  const { pathname } = useLocation();
  const { settings } = useSite();

  if (settings?.publicMaintenanceMode && !AUTH_ROUTES.has(pathname)) {
    return <MaintenanceNotice scope="public" />;
  }

  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<Page><HomePage /></Page>} />
        <Route path="innovations" element={<Page><InnovationsPage /></Page>} />
        <Route path="innovations/:id" element={<Page><InnovationDetailPage /></Page>} />
        <Route path="innovators/:id" element={<Page><InnovatorProfilePage /></Page>} />
        <Route path="ideas" element={<Page><IdeasPage /></Page>} />
        <Route path="ideas/:id" element={<Page><IdeaDetailPage /></Page>} />
        <Route path="login" element={<Page><LoginPage /></Page>} />
        <Route path="register" element={<Page><RegisterPage /></Page>} />
        <Route path="forgot-password" element={<Page><ForgotPasswordPage /></Page>} />
        <Route path="reset-password" element={<Page><ResetPasswordPage /></Page>} />
        <Route path="verify-email" element={<Page><VerifyEmailPage /></Page>} />
        <Route path="pending-approval" element={<Page><PendingApprovalPage /></Page>} />
        <Route path="legal/:slug" element={<Page><LegalDocumentRoute /></Page>} />
        <Route path="about" element={<Page><AboutPage /></Page>} />
        <Route path="*" element={<Page><ComingSoon /></Page>} />
      </Route>
    </Routes>
  );
}