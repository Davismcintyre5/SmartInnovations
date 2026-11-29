import { useState, useRef, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { InnovatorHeader } from './InnovatorHeader';
import { InnovatorFooter } from './InnovatorFooter';
import { InnovatorSidebar } from './InnovatorSidebar';
import { InnovatorMobileNav } from './InnovatorMobileNav';

export function InnovatorLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const { pathname } = useLocation();

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-gray-950">
      <InnovatorSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <InnovatorHeader onMenuClick={() => setMobileOpen(true)} />
        <main ref={mainRef} className="flex-1 overflow-y-auto p-4 lg:p-6">
          <div className="mx-auto w-full max-w-6xl">
            <Outlet />
          </div>
        </main>
        <InnovatorFooter />
      </div>
      <InnovatorMobileNav open={mobileOpen} onClose={() => setMobileOpen(false)} />
    </div>
  );
}