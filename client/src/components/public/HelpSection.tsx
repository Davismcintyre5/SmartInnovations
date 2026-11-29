import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useSite } from '@/context/SiteContext';

export function HelpSection() {
  const { settings } = useSite();
  const whatsappNumber = settings?.supportWhatsapp?.replace(/\D/g, '');
  const hasContact = Boolean(
    settings?.supportEmail || settings?.supportPhone || whatsappNumber || settings?.schoolAddress
  );

  return (
    <section className="bg-gray-100 py-16 dark:bg-gray-900/60 sm:py-20">
      <div className="container grid gap-8 lg:grid-cols-2 lg:items-center">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-600 dark:text-brand-400">We’re here to help</p>
          <h2 className="mt-2 text-3xl font-bold text-gray-900 dark:text-gray-100">Need a hand?</h2>
          <p className="mt-3 max-w-xl text-gray-600 dark:text-gray-400">
            Contact the team if you have questions about joining, sharing an innovation, or using the platform.
          </p>
          {settings?.contactHours && (
            <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">{settings.contactHours}</p>
          )}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {settings?.supportEmail && (
            <a href={`mailto:${settings.supportEmail}`} className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white p-4 text-gray-800 hover:border-brand-400 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100">
              <Mail size={18} className="text-brand-500" />
              <span className="break-all text-sm">{settings.supportEmail}</span>
            </a>
          )}
          {settings?.supportPhone && (
            <a href={`tel:${settings.supportPhone}`} className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white p-4 text-gray-800 hover:border-brand-400 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100">
              <Phone size={18} className="text-brand-500" />
              <span className="text-sm">{settings.supportPhone}</span>
            </a>
          )}
          {whatsappNumber && (
            <a href={`https://wa.me/${whatsappNumber}`} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white p-4 text-gray-800 hover:border-brand-400 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100">
              <MessageCircle size={18} className="text-brand-500" />
              <span className="text-sm">Chat on WhatsApp</span>
            </a>
          )}
          {settings?.schoolAddress && (
            <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white p-4 text-gray-800 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100">
              <MapPin size={18} className="shrink-0 text-brand-500" />
              <span className="text-sm">{settings.schoolAddress}</span>
            </div>
          )}
          {!hasContact && (
            <p className="rounded-lg border border-dashed border-gray-300 p-4 text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400 sm:col-span-2">
              Support contact details have not been added yet.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
