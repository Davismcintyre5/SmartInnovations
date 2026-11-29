import { Link } from 'react-router-dom';
import { Construction, ArrowLeft, Shield } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { Button } from '@/components/ui/Button';
import { useSite } from '@/context/SiteContext';

export default function ComingSoon() {
  const { settings } = useSite();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4 dark:bg-gray-950">
      <div className="w-full max-w-md space-y-8 text-center">
        <Logo size="lg" href={null} />

        <div className="flex justify-center">
          <div className="rounded-full bg-brand-50 p-4 dark:bg-brand-500/10">
            <Construction size={40} className="text-brand-500" />
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">
            Coming soon
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            This part of {settings?.siteName || 'the site'} is under construction.
            The admin panel is ready — everything else is on the way.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Link to="/">
            <Button variant="outline" fullWidth>
              <ArrowLeft size={16} /> Back home
            </Button>
          </Link>
          <Link to="/admin/login">
            <Button fullWidth>
              <Shield size={16} /> Admin sign in
            </Button>
          </Link>
        </div>

        <p className="text-xs text-gray-400 dark:text-gray-500">
          © {settings?.year ?? new Date().getFullYear()} {settings?.schoolName}
        </p>
      </div>
    </div>
  );
}