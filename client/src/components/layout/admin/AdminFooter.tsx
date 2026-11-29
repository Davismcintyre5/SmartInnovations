import { useSite } from '@/context/SiteContext';

export function AdminFooter() {
  const { settings } = useSite();
  return (
    <footer className="border-t border-gray-200 bg-white px-4 py-4 text-xs text-gray-500 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-400 lg:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span>© {settings?.year} {settings?.schoolName} · Admin</span>
        {settings?.supportEmail && (
          <a href={`mailto:${settings.supportEmail}`} className="hover:text-indigo-500">Support: {settings.supportEmail}</a>
        )}
      </div>
    </footer>
  );
}