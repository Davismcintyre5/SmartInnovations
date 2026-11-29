import { useEffect, useState } from 'react';
import { Cookie } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/hooks/useToast';

const CONSENT_KEY = 'smartinnovations-cookie-consent-v1';

interface CookieConsentProps {
  onOpenLegal: (slug: string) => void;
}

export function CookieConsent({ onOpenLegal }: CookieConsentProps) {
  const [visible, setVisible] = useState(true);
  const [storageUnavailable, setStorageUnavailable] = useState(false);
  const toast = useToast();

  useEffect(() => {
    try {
      setVisible(window.localStorage.getItem(CONSENT_KEY) === null);
    } catch {
      setStorageUnavailable(true);
    }
  }, []);

  const choose = (choice: 'all' | 'essential') => {
    try {
      window.localStorage.setItem(CONSENT_KEY, JSON.stringify({
        choice,
        savedAt: new Date().toISOString(),
      }));
    } catch {
      setStorageUnavailable(true);
      toast.error('Your cookie preference could not be saved on this device.');
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <section
      aria-label="Cookie consent"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white p-4 shadow-xl dark:border-gray-800 dark:bg-gray-900"
    >
      <div className="container flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Cookie size={20} className="mt-0.5 shrink-0 text-brand-500" />
          <div>
            <h2 className="font-semibold text-gray-900 dark:text-gray-100">Your cookie choices</h2>
            <p className="mt-1 max-w-2xl text-sm text-gray-600 dark:text-gray-300">
              Essential cookies support secure sign-in. Choose whether to allow optional cookies, and
              read our{' '}
              <button
                type="button"
                onClick={() => onOpenLegal('cookie-policy')}
                className="font-medium text-brand-600 underline dark:text-brand-400"
              >
                Cookie Policy
              </button>.
            </p>
            {storageUnavailable && (
                <p role="status" className="mt-1 text-xs text-amber-700 dark:text-amber-300">
                  Your preference may not be remembered on this device.
                </p>
            )}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">
          <Button variant="outline" size="sm" onClick={() => choose('essential')}>Essential only</Button>
          <Button size="sm" onClick={() => choose('all')}>Accept all</Button>
        </div>
      </div>
    </section>
  );
}
