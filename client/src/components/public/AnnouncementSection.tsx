import { Megaphone } from 'lucide-react';
import { useSite } from '@/context/SiteContext';

export function AnnouncementSection() {
  const { settings } = useSite();
  if (!settings?.announcement) return null;

  return (
    <div role="status" className="bg-brand-50 px-4 py-3 dark:bg-brand-950/40">
      <div className="container flex items-start gap-2 text-sm text-brand-900 dark:text-brand-100">
        <Megaphone size={18} className="mt-0.5 shrink-0" />
        <p>{settings.announcement}</p>
      </div>
    </div>
  );
}
