import { Logo } from '@/components/ui/Logo';

interface MaintenanceNoticeProps {
  scope: 'public' | 'portal';
}

export function MaintenanceNotice({ scope }: MaintenanceNoticeProps) {
  const serviceName = scope === 'portal' ? 'Innovator Portal' : 'Public Site';

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4 text-center dark:bg-gray-950">
      <Logo size="lg" href={null} />
      <div className="mt-10 max-w-lg">
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">
          {serviceName} under maintenance
        </h1>
        <p className="mt-3 text-sm text-gray-600 dark:text-gray-400">
          We’re making updates and will be back soon. Other parts of the site remain available.
        </p>
      </div>
    </main>
  );
}
