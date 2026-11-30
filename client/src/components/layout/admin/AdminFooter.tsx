import { useSite } from '@/context/SiteContext';

export function AdminFooter() {
  const { settings } = useSite();
  return (
    <footer className="border-t border-gray-200 bg-white px-4 py-4 text-xs text-gray-500 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-400 lg:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span>© {settings?.year} {settings?.schoolName} · Admin</span>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {settings?.supportEmail && (
            <a href={`mailto:${settings.supportEmail}`} className="hover:text-indigo-500">Support: {settings.supportEmail}</a>
          )}
          <span>
            Developed by{' '}
            <a href="https://hdm.co.ke" target="_blank" rel="noreferrer" className="font-medium hover:text-indigo-500">
              HDM Technologies
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
}