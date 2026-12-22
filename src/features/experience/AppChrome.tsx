import { useEffect, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { useT } from '@/i18n';
import { track } from '@/lib/analytics';
import { useLocalPreference } from '@/lib/useLocalPreference';

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/** Offers "add to home screen" once the browser says the site can be installed. */
export function InstallPrompt() {
  const { t } = useT();
  const [deferred, setDeferred] = useState<InstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useLocalPreference('farmora:install-dismissed', false);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as InstallPromptEvent);
    };
    const onInstalled = () => {
      track('install');
      setDeferred(null);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (!deferred || dismissed) return null;
  return (
    <div
      role="region"
      aria-label={t('app.install')}
      className="fixed inset-x-3 bottom-20 z-40 mx-auto flex max-w-md animate-fade-up items-center gap-3 rounded-2xl border border-line bg-paper p-3.5 shadow-soft md:bottom-5"
    >
      <img src="/icon-192.png" alt="" width={44} height={44} className="rounded-xl" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-forest">{t('app.install')}</p>
        <p className="text-xs text-muted">{t('app.installText')}</p>
      </div>
      <button
        type="button"
        onClick={async () => {
          await deferred.prompt();
          await deferred.userChoice.catch(() => undefined);
          setDeferred(null);
        }}
        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-forest px-3.5 text-sm font-bold text-white hover:bg-forest-700"
      >
        <Icon name="download" size={16} /> {t('app.installCta')}
      </button>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label={t('app.dismiss')}
        className="grid size-9 place-items-center rounded-full text-muted hover:bg-cream"
      >
        <Icon name="close" size={16} />
      </button>
    </div>
  );
}

/** A slim notice while the phone has no connection. */
export function OfflineNotice() {
  const { t } = useT();
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' && !navigator.onLine);
  useEffect(() => {
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  if (!offline) return null;
  return (
    <p
      role="status"
      className="flex items-center justify-center gap-2 bg-warn-bg px-4 py-2 text-center text-sm font-semibold text-warn-ink"
    >
      <Icon name="wifiOff" size={16} /> {t('app.offline')}
    </p>
  );
}
