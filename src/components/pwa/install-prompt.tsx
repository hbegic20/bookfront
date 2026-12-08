'use client';

import { useEffect, useState } from 'react';
import { dismissInstallCard, installCardDismissed, installPlatform, isStandalone, type InstallPlatform } from '@/lib/pwa/client';

/** Chrome/Edge/Samsung Internet event, not in the TS DOM types yet. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/**
 * "Dodaj na početni ekran" card.
 * - Android: our own button that opens the browser's install dialog.
 * - iPhone/iPad: Safari has no install dialog, so we show the two steps (Share → Add to Home Screen).
 * - Desktop and already-installed: nothing.
 * Shown after a visit has some intent (prop `when`), never on first paint, and hidden for 14 days after "Ne sada".
 * Copy comes from props so it can go through next-intl.
 */
export function InstallPrompt({
  appName,
  iconSrc,
  when = true,
  text,
}: {
  appName: string;
  /** e.g. "/msdesign/icons/192.png" (iconPath from lib/pwa/manifest) */
  iconSrc: string;
  when?: boolean;
  text: {
    title: string;
    body: string;
    install: string;
    notNow: string;
    iosStep1: string;
    iosStep2: string;
  };
}) {
  const [platform, setPlatform] = useState<InstallPlatform | null>(null);
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    setPlatform(installPlatform(navigator.userAgent, isStandalone(), navigator.maxTouchPoints));
    setHidden(installCardDismissed());
    const onPrompt = (e: Event) => {
      e.preventDefault(); // keep the browser's mini-infobar away; we show our own card
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setHidden(true);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const canShow = when && !hidden && ((platform === 'android' && deferred) || platform === 'ios');
  if (!canShow) return null;

  const close = () => {
    dismissInstallCard();
    setHidden(true);
  };

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice;
    setDeferred(null);
    setHidden(true);
  };

  return (
    <section
      aria-label={text.title}
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-md rounded-brand border border-border bg-surface p-4 text-fg shadow-lg"
    >
      <div className="flex items-start gap-3">
        <img src={iconSrc} alt="" width={48} height={48} className="rounded-xl" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 className="m-0 text-base font-semibold normal-case">{text.title.replace('{app}', appName)}</h2>
          <p className="m-0 text-sm text-muted">{text.body}</p>
        </div>
      </div>

      {platform === 'ios' ? (
        <ol className="mt-3 flex list-none flex-col gap-2 p-0 text-sm">
          <li className="flex items-center gap-2">
            <ShareIcon /> {text.iosStep1}
          </li>
          <li className="flex items-center gap-2">
            <PlusIcon /> {text.iosStep2}
          </li>
        </ol>
      ) : null}

      <div className="mt-3 flex gap-2">
        {platform === 'android' ? (
          <button type="button" onClick={install} className="min-h-11 flex-1 rounded-brand bg-primary px-4 font-semibold text-primary-fg">
            {text.install}
          </button>
        ) : null}
        <button type="button" onClick={close} className="min-h-11 rounded-brand border border-border px-4 text-fg">
          {text.notNow}
        </button>
      </div>
    </section>
  );
}

function ShareIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3v12" />
      <path d="M8 7l4-4 4 4" />
      <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="4" />
      <path d="M12 8v8M8 12h8" />
    </svg>
  );
}
