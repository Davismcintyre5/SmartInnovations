import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardBody } from '@/components/ui/Card';
import { Logo } from '@/components/ui/Logo';

interface AuthPageLayoutProps {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthPageLayout({ title, description, children, footer }: AuthPageLayoutProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-10 dark:bg-gray-950">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <Logo size="lg" />
        </div>
        <Card>
          <CardBody className="space-y-5">
            <header>
              <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">{title}</h1>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{description}</p>
            </header>
            {children}
          </CardBody>
        </Card>
        {footer && (
          <div className="text-center text-sm text-gray-500 dark:text-gray-400">
            {footer}
          </div>
        )}
        <p className="text-center text-xs text-gray-400 dark:text-gray-500">
          <Link to="/" className="hover:underline">Back to site</Link>
        </p>
      </div>
    </main>
  );
}
