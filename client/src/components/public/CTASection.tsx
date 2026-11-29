import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { useSite } from '@/context/SiteContext';

export function CTASection() {
  const { settings } = useSite();
  const registrationOpen = Boolean(settings?.registrationOpen);

  return (
    <section className="container py-16 sm:py-20">
      <div className="rounded-2xl bg-gray-900 px-6 py-12 text-center text-white dark:bg-brand-950 sm:px-12 sm:py-16">
        <p className="text-sm font-semibold uppercase tracking-wide text-brand-300">Be part of what comes next</p>
        <h2 className="mx-auto mt-3 max-w-2xl text-3xl font-bold sm:text-4xl">
          Have an idea worth sharing?
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-white/75">
          Bring your perspective, find collaborators, and help turn promising ideas into real-world impact.
        </p>
        <Link to={registrationOpen ? '/register' : '/innovations'} className="mt-7 inline-flex">
          <Button variant="secondary" size="lg">
            {registrationOpen ? 'Create your account' : 'Explore projects'}
            <ArrowRight size={18} />
          </Button>
        </Link>
      </div>
    </section>
  );
}
