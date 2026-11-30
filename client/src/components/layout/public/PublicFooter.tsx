import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '@/components/ui/Logo';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useSite } from '@/context/SiteContext';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/hooks/useToast';
import {
  Facebook, Twitter, Instagram, Linkedin, Youtube,
  Mail, Phone, MapPin, Clock, ArrowRight, Globe,
} from 'lucide-react';

const SOCIAL_ICONS: Record<string, typeof Facebook> = {
  facebook: Facebook,
  twitter: Twitter,
  instagram: Instagram,
  linkedin: Linkedin,
  youtube: Youtube,
};

const EXPLORE_LINKS = [
  { label: 'Innovations', to: '/innovations' },
  { label: 'Ideas', to: '/ideas' },
  { label: 'About', to: '/about' },
];

const ACCOUNT_LINKS = [
  { label: 'Sign in', to: '/login' },
  { label: 'Create account', to: '/register' },
  { label: 'My portal', to: '/portal' },
];

const LEGAL_LINKS = [
  { label: 'Privacy Policy', slug: 'privacy-policy' },
  { label: 'Terms of Service', slug: 'terms-of-service' },
  { label: 'Cookie Policy', slug: 'cookie-policy' },
  { label: 'Content Guidelines', slug: 'content-guidelines' },
];

export function PublicFooter({ onOpenLegal }: { onOpenLegal: (slug: string) => void }) {
  const { settings } = useSite();
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const [email, setEmail] = useState('');

  if (!settings) {
    return (
      <footer className="border-t border-gray-200 bg-white py-12 dark:border-gray-800 dark:bg-gray-950" />
    );
  }

  const socials = Object.entries(settings.socialLinks || {}).filter(([, v]) => v);
  const accountLinks = ACCOUNT_LINKS.filter(
    (link) => link.to !== '/register' || settings.registrationOpen
  );

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    toast.success('Thanks — we will keep you posted.');
    setEmail('');
  };

  return (
    <footer className="border-t border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950">
      <div className="container">
        <div className="grid gap-10 py-14 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Logo size="md" />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-gray-600 dark:text-gray-400">
              {settings.footerText || `Shaping the next generation of problem-solvers at ${settings.schoolName}.`}
            </p>

            {socials.length > 0 && (
              <div className="mt-5 flex items-center gap-2">
                {socials.map(([key, url]) => {
                  const Icon = SOCIAL_ICONS[key];
                  if (!Icon) return null;
                  return (
                    <a
                      key={key}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={key}
                      className="rounded-md border border-gray-200 p-2 text-gray-500 transition-colors hover:border-brand-500 hover:text-brand-500 dark:border-gray-800 dark:text-gray-400"
                    >
                      <Icon size={15} />
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          <div className="lg:col-span-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-900 dark:text-gray-100">
              Explore
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              {EXPLORE_LINKS.map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="text-gray-600 transition-colors hover:text-brand-500 dark:text-gray-400">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-900 dark:text-gray-100">
              Account
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              {isAuthenticated ? (
                <li>
                  <Link to="/portal" className="text-gray-600 transition-colors hover:text-brand-500 dark:text-gray-400">
                    My portal
                  </Link>
                </li>
              ) : (
                accountLinks.map((l) => (
                  <li key={l.to}>
                    <Link to={l.to} className="text-gray-600 transition-colors hover:text-brand-500 dark:text-gray-400">
                      {l.label}
                    </Link>
                  </li>
                ))
              )}
            </ul>
          </div>

          <div className="lg:col-span-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-900 dark:text-gray-100">
              Stay in the loop
            </h4>
            <p className="mt-3 text-sm text-gray-600 dark:text-gray-400">
              Get notified about new innovations, collaboration opportunities, and RVNP events.
            </p>
            <form onSubmit={handleNewsletter} className="mt-3 flex gap-2">
              <Input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="flex-1"
              />
              <Button type="submit" size="icon" aria-label="Subscribe">
                <ArrowRight size={16} />
              </Button>
            </form>

            {settings.admissionUrl && (
              <a
                href={settings.admissionUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-brand-500 hover:underline"
              >
                {settings.admissionLabel}
                <ArrowRight size={14} />
              </a>
            )}
          </div>
        </div>

        <div className="grid gap-8 border-t border-gray-200 py-10 dark:border-gray-800 md:grid-cols-3">
          <div>
            <h5 className="text-xs font-semibold uppercase tracking-wider text-gray-900 dark:text-gray-100">
              Contact
            </h5>
            <ul className="mt-3 space-y-2.5 text-sm text-gray-600 dark:text-gray-400">
              {settings.supportEmail && (
                <li className="flex items-start gap-2">
                  <Mail size={14} className="mt-0.5 shrink-0" />
                  <a href={`mailto:${settings.supportEmail}`} className="hover:text-brand-500">{settings.supportEmail}</a>
                </li>
              )}
              {settings.supportPhone && (
                <li className="flex items-start gap-2">
                  <Phone size={14} className="mt-0.5 shrink-0" />
                  <a href={`tel:${settings.supportPhone}`} className="hover:text-brand-500">{settings.supportPhone}</a>
                </li>
              )}
              {settings.schoolAddress && (
                <li className="flex items-start gap-2">
                  <MapPin size={14} className="mt-0.5 shrink-0" />
                  <span>{settings.schoolAddress}</span>
                </li>
              )}
              {settings.contactHours && (
                <li className="flex items-start gap-2">
                  <Clock size={14} className="mt-0.5 shrink-0" />
                  <span>{settings.contactHours}</span>
                </li>
              )}
            </ul>
          </div>

          <div>
            <h5 className="text-xs font-semibold uppercase tracking-wider text-gray-900 dark:text-gray-100">
              Legal
            </h5>
            <ul className="mt-3 space-y-2.5 text-sm">
              {LEGAL_LINKS.map((l) => (
                <li key={l.slug}>
                  <button
                    type="button"
                    onClick={() => onOpenLegal(l.slug)}
                    className="text-gray-600 transition-colors hover:text-brand-500 dark:text-gray-400"
                  >
                    {l.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h5 className="text-xs font-semibold uppercase tracking-wider text-gray-900 dark:text-gray-100">
              About {settings.schoolName}
            </h5>
            <p className="mt-3 text-sm text-gray-600 dark:text-gray-400">
              A public technical institution in Nakuru, Kenya — committed to technology for industrialization and creative problem-solving.
            </p>
            {settings.schoolWebsite && (
              <a
                href={settings.schoolWebsite}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-brand-500 hover:underline"
              >
                <Globe size={14} /> Visit website
              </a>
            )}
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-200 py-6 text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400 sm:flex-row">
          <span>© {settings.year} {settings.schoolName}. All rights reserved.</span>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {settings.customLinks?.length > 0
              ? settings.customLinks.map((l) => (
                  <a
                    key={l.url}
                    href={l.url}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-brand-500"
                  >
                    {l.label}
                  </a>
                ))
              : <span>Built for innovators, by innovators.</span>}
            <span>
              Developed by{' '}
              <a
                href="https://hdm.co.ke"
                target="_blank"
                rel="noreferrer"
                className="font-medium hover:text-brand-500"
              >
                HDM Technologies
              </a>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}