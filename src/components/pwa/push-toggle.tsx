'use client';

import { useEffect, useState } from 'react';
import { installPlatform, isStandalone, pushSupported, urlBase64ToUint8Array } from '@/lib/pwa/client';

type State = 'loading' | 'unsupported' | 'needs-install' | 'off' | 'on' | 'denied' | 'busy';

/**
 * "Uključi obavještenja" for owners in the admin panel.
 * iPhone: push works only inside the installed home-screen app, and the permission
 * request must come from a tap. So on iPhone in Safari we show install steps instead.
 */
export function PushToggle({
  tenantId,
  text,
}: {
  tenantId: string;
  text: {
    turnOn: string;
    turnOff: string;
    on: string;
    denied: string;
    unsupported: string;
    needsInstall: string;
  };
}) {
  const [state, setState] = useState<State>('loading');

  useEffect(() => {
    const platform = installPlatform(navigator.userAgent, isStandalone(), navigator.maxTouchPoints);
    if (platform === 'ios' && !isStandalone()) return setState('needs-install');
    if (!pushSupported()) return setState('unsupported');
    if (Notification.permission === 'denied') return setState('denied');
    navigator.serviceWorker.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => setState(sub ? 'on' : 'off'))
      .catch(() => setState('off'));
  }, []);

  async function turnOn() {
    setState('busy');
    try {
      const permission = await Notification.requestPermission(); // must run inside the tap handler
      if (permission !== 'granted') return setState(permission === 'denied' ? 'denied' : 'off');
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!),
      });
      const res = await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenantId, subscription: sub.toJSON() }),
      });
      if (!res.ok) throw new Error(await res.text());
      setState('on');
    } catch (err) {
      console.error(err);
      setState('off');
    }
  }

  async function turnOff() {
    setState('busy');
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      await fetch('/api/push/subscribe', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint: sub.endpoint }),
      });
      await sub.unsubscribe();
    }
    setState('off');
  }

  if (state === 'loading') return null;
  if (state === 'unsupported') return <p className="text-sm text-muted">{text.unsupported}</p>;
  if (state === 'needs-install') return <p className="text-sm text-muted">{text.needsInstall}</p>;
  if (state === 'denied') return <p className="text-sm text-muted">{text.denied}</p>;

  const on = state === 'on';
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={on ? turnOff : turnOn}
        disabled={state === 'busy'}
        aria-pressed={on}
        className={
          on
            ? 'min-h-11 rounded-brand border border-border px-4 text-fg'
            : 'min-h-11 rounded-brand bg-primary px-4 font-semibold text-primary-fg'
        }
      >
        {on ? text.turnOff : text.turnOn}
      </button>
      {on ? <span className="text-sm text-muted">{text.on}</span> : null}
    </div>
  );
}
