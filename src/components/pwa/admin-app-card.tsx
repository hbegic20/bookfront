'use client';

import { useCallback, useId, useState } from 'react';
import Image from 'next/image';
import { BellRing } from 'lucide-react';
import { sendTestPush, type TestPushResult } from '@/app/admin/[tenant]/(panel)/push-actions';
import { primaryButton, secondaryButton } from '@/components/ui/styles';
import { ADMIN_CARD_DISMISS_KEY, dismissInstallCard, installCardDismissed, installPlatform, isStandalone, type InstallPlatform } from '@/lib/pwa/client';
import { PushToggle } from './push-toggle';
import { useBrowserValue } from './use-browser-value';
import { useInstallEvent } from './use-install-event';

type TestError = Extract<TestPushResult, { ok: false }>['reason'];

export interface AdminAppCardText {
  title: string;
  body: string;
  install: string;
  iosStep1: string;
  iosStep2: string;
  iosStep3: string;
  notNow: string;
  test: string;
  testSending: string;
  testSent: string;
  testError: Record<TestError, string>;
  push: { turnOn: string; turnOff: string; on: string; denied: string; unsupported: string; needsInstall: string };
}

export function AdminAppCard({
  slug,
  tenantId,
  iconSrc,
  text,
}: {
  slug: string;
  tenantId: string;
  iconSrc: string;
  text: AdminAppCardText;
}) {
  const titleId = useId();
  const platform = useBrowserValue<InstallPlatform | null>(
    () => installPlatform(navigator.userAgent, isStandalone(), navigator.maxTouchPoints),
    null,
  );
  const dismissed = useBrowserValue(() => installCardDismissed(Date.now(), ADMIN_CARD_DISMISS_KEY), true);
  const { canInstall, installed, install } = useInstallEvent();
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [closed, setClosed] = useState(false);
  const [test, setTest] = useState<'sending' | 'sent' | TestError | null>(null);
  const onChange = useCallback((sub: PushSubscription | null) => {
    setSubscription(sub);
    setTest(null);
  }, []);

  if (platform === null) return null;

  async function sendTest() {
    if (!subscription) return;
    setTest('sending');
    const result = await sendTestPush(slug, subscription.endpoint);
    setTest(result.ok ? 'sent' : result.reason);
  }

  if (subscription) {
    return (
      <section aria-labelledby={titleId} className="flex flex-col gap-3 rounded-brand border border-border p-4">
        <h2 id={titleId} className="sr-only">
          {text.title}
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <BellRing aria-hidden="true" size={20} className="shrink-0 text-primary" />
          <PushToggle tenantId={tenantId} text={text.push} onChange={onChange} />
          <button type="button" onClick={sendTest} disabled={test === 'sending'} className={secondaryButton}>
            {test === 'sending' ? text.testSending : text.test}
          </button>
        </div>
        <p role="status" className="text-sm text-muted empty:hidden">
          {test === 'sent' ? text.testSent : test && test !== 'sending' ? text.testError[test] : ''}
        </p>
      </section>
    );
  }

  if (dismissed || closed) return null;

  const close = () => {
    dismissInstallCard(Date.now(), ADMIN_CARD_DISMISS_KEY);
    setClosed(true);
  };

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-4 rounded-brand border border-primary bg-primary-soft p-5">
      <div className="flex items-start gap-4">
        <Image src={iconSrc} alt="" width={56} height={56} unoptimized className="shrink-0 rounded-2xl" />
        <div className="min-w-0">
          <h2 id={titleId} className="text-xl font-bold">
            {text.title}
          </h2>
          <p className="mt-1">{text.body}</p>
        </div>
      </div>

      {platform === 'ios' ? (
        <ol className="flex list-decimal flex-col gap-1 pl-6">
          <li>{text.iosStep1}</li>
          <li>{text.iosStep2}</li>
          <li>{text.iosStep3}</li>
        </ol>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          {canInstall && !installed ? (
            <button type="button" onClick={install} className={primaryButton}>
              {text.install}
            </button>
          ) : null}
          <PushToggle tenantId={tenantId} text={text.push} onChange={onChange} />
        </div>
      )}

      <div>
        <button type="button" onClick={close} className="min-h-11 font-semibold underline-offset-4 hover:underline">
          {text.notNow}
        </button>
      </div>
    </section>
  );
}
