import { ArrowRight, Lightbulb } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { useSite } from '@/context/SiteContext';

export function HeroSection() {
  const { settings } = useSite();
  const siteName = settings?.siteName || 'Innovation Hub';

  return (
    <section className="overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-indigo-700 text-white">
      <div className="container grid min-h-[440px] items-center gap-10 py-16 lg:grid-cols-2 lg:py-24">
        <div className="max-w-2xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-sm">
            <Lightbulb size={16} />
            <span>{siteName}</span>
          </div>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
            Ideas into impact.
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/85">
            Discover practical innovations, share fresh ideas, and connect with people building
            solutions for {settings?.schoolName || 'our community'} and beyond.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to={settings?.registrationOpen ? '/register' : '/innovations'}>
              <Button variant="secondary" size="lg">
                {settings?.registrationOpen ? 'Join the community' : 'Explore innovations'}
                <ArrowRight size={18} />
              </Button>
            </Link>
            <Link to={settings?.registrationOpen ? '/innovations' : '/ideas'}>
              <Button
                variant="outline"
                size="lg"
                className="border-white/40 bg-white/5 text-white hover:bg-white/15 dark:text-white"
              >
                {settings?.registrationOpen ? 'Explore innovations' : 'Browse ideas'}
              </Button>
            </Link>
          </div>
        </div>
        <div className="hidden justify-center lg:flex">
          <div className="relative flex h-72 w-72 items-center justify-center rounded-full border border-white/20 bg-white/10">
            <div className="absolute h-56 w-56 rounded-full border border-white/25" />
            <div className="absolute h-40 w-40 rounded-full border border-white/30" />
            <Lightbulb size={88} strokeWidth={1.2} className="text-white/90" />
          </div>
        </div>
      </div>
    </section>
  );
}
