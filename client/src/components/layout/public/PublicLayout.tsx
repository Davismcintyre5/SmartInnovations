import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { PublicHeader } from './PublicHeader';
import { PublicFooter } from './PublicFooter';
import { useScrollTop } from '@/hooks/useScrollTop';
import { CookieConsent } from '@/components/public/CookieConsent';
import { LegalModal } from '@/components/public/LegalModal';

export function PublicLayout() {
  const [legalSlug, setLegalSlug] = useState<string | null>(null);
  useScrollTop();
  return (
    <div className="flex min-h-screen flex-col bg-gray-50 dark:bg-gray-950">
      <PublicHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      <PublicFooter onOpenLegal={setLegalSlug} />
      <CookieConsent onOpenLegal={setLegalSlug} />
      <LegalModal slug={legalSlug} onClose={() => setLegalSlug(null)} />
    </div>
  );
}