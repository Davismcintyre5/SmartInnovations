import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { PublicLayout } from '@/components/layout/public/PublicLayout';
import { Spinner } from '@/components/ui/Spinner';

const ComingSoon = lazy(() => import('./ComingSoon'));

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
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<Page><ComingSoon /></Page>} />
        <Route path="innovations" element={<Page><ComingSoon /></Page>} />
        <Route path="innovations/:id" element={<Page><ComingSoon /></Page>} />
        <Route path="ideas" element={<Page><ComingSoon /></Page>} />
        <Route path="ideas/:id" element={<Page><ComingSoon /></Page>} />
        <Route path="login" element={<Page><ComingSoon /></Page>} />
        <Route path="register" element={<Page><ComingSoon /></Page>} />
        <Route path="forgot-password" element={<Page><ComingSoon /></Page>} />
        <Route path="reset-password" element={<Page><ComingSoon /></Page>} />
        <Route path="verify-email" element={<Page><ComingSoon /></Page>} />
        <Route path="pending-approval" element={<Page><ComingSoon /></Page>} />
        <Route path="legal/:slug" element={<Page><ComingSoon /></Page>} />
        <Route path="about" element={<Page><ComingSoon /></Page>} />
        <Route path="*" element={<Page><ComingSoon /></Page>} />
      </Route>
    </Routes>
  );
}