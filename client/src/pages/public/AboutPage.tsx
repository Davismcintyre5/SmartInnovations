import { ArrowRight, Compass, Lightbulb, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { useSite } from '@/context/SiteContext';

export default function AboutPage() {
  const { settings } = useSite();
  const siteName = settings?.siteName || 'Innovation Hub';
  const schoolName = settings?.schoolName || 'our community';

  return (
    <div className="space-y-16 pb-16 sm:space-y-20">
      <section className="bg-gray-100 py-16 dark:bg-gray-900/60 sm:py-24">
        <div className="container max-w-4xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-600 dark:text-brand-400">About {siteName}</p>
          <h1 className="mt-3 text-4xl font-bold text-gray-900 dark:text-gray-100 sm:text-5xl">
            A community for people who build what’s next.
          </h1>
          <p className="mx-auto mt-6 max-w-3xl text-lg leading-relaxed text-gray-600 dark:text-gray-300">
            {siteName} is a space for the {schoolName} community to discover practical innovations,
            share early ideas, and connect around meaningful challenges.
          </p>
        </div>
      </section>

      <section className="container">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-lg border border-gray-200 p-6 dark:border-gray-800">
            <span className="inline-flex rounded-lg bg-brand-50 p-3 text-brand-600 dark:bg-brand-950/50 dark:text-brand-400"><Lightbulb size={22} /></span>
            <h2 className="mt-4 text-lg font-semibold text-gray-900 dark:text-gray-100">Share practical ideas</h2>
            <p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-400">Give promising concepts a place to be seen, discussed, and developed.</p>
          </div>
          <div className="rounded-lg border border-gray-200 p-6 dark:border-gray-800">
            <span className="inline-flex rounded-lg bg-brand-50 p-3 text-brand-600 dark:bg-brand-950/50 dark:text-brand-400"><Compass size={22} /></span>
            <h2 className="mt-4 text-lg font-semibold text-gray-900 dark:text-gray-100">Explore new solutions</h2>
            <p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-400">Find projects across fields and learn how people are addressing real needs.</p>
          </div>
          <div className="rounded-lg border border-gray-200 p-6 dark:border-gray-800">
            <span className="inline-flex rounded-lg bg-brand-50 p-3 text-brand-600 dark:bg-brand-950/50 dark:text-brand-400"><UsersRound size={22} /></span>
            <h2 className="mt-4 text-lg font-semibold text-gray-900 dark:text-gray-100">Connect and collaborate</h2>
            <p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-400">Meet people with complementary skills and turn shared interests into action.</p>
          </div>
        </div>
      </section>

      <section className="container grid gap-8 rounded-xl bg-brand-50 p-6 dark:bg-brand-950/40 sm:p-10 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Take part in the community</h2>
          <p className="mt-2 max-w-2xl text-gray-600 dark:text-gray-300">
            Browse current projects or sign in to share your own work and connect with innovators.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/innovations"><Button variant="outline">Explore innovations</Button></Link>
          {settings?.registrationOpen && (
            <Link to="/register"><Button>Create an account <ArrowRight size={16} /></Button></Link>
          )}
        </div>
      </section>

      {(settings?.schoolWebsite || settings?.admissionUrl) && (
        <section className="container flex flex-wrap gap-x-6 gap-y-3 text-sm">
          {settings.schoolWebsite && (
            <a href={settings.schoolWebsite} target="_blank" rel="noreferrer" className="font-medium text-brand-600 hover:underline dark:text-brand-400">
              Visit {schoolName} <ArrowRight size={14} className="inline" />
            </a>
          )}
          {settings.admissionUrl && (
            <a href={settings.admissionUrl} target="_blank" rel="noreferrer" className="font-medium text-brand-600 hover:underline dark:text-brand-400">
              {settings.admissionLabel || 'Admissions'} <ArrowRight size={14} className="inline" />
            </a>
          )}
        </section>
      )}
    </div>
  );
}
