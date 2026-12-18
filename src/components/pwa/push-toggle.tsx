'use client';

import { useEffect, useState } from 'react';
import { installPlatform, isStandalone, pushSupported, urlBase64ToUint8Array } from '@/lib/pwa/client';
import { useBrowserValue } from './use-browser-value';

type Support = 'unsupported' | 'needs-install' | 'denied' | 'ok';
type State = 'loading' | 'off' | 'on' | 'denied' | 'busy';

function readSupport(): Support {
  const platform = installPlatform(navigator.userAgent, isStandalone(), navigator.maxTouchPoints);
  if (platform === 'ios' && !isStandalone()) return 'needs-install';
  if (!pushSupported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  return 'ok';
}

export function PushToggle({
  tenantId,
  text,
  onChange,
}: {
  tenantId: string;
  onChange?: (subscription: PushSubscription | null) => void;
  text: {
    turnOn: string;
    turnOff: string;
    on: string;
    denied: string;
    unsupported: string;
    needsInstall: string;
  };
}) {
  const support = useBrowserValue<Support | null>(readSupport, null);
  const [state, setState] = useState<State>('loading');

  useEffect(() => {
    if (support !== 'ok') return;
    let cancelled = false;
    navigator.serviceWorker.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => {
        if (cancelled) return;
        setState(sub ? 'on' : 'off');
        onChange?.(sub);
      })
      .catch(() => !cancelled && setState('off'));
    return () => {
      cancelled = true;
    };
  }, [support, onChange]);

  async function turnOn() {
    setState('busy');
    try {
      const permission = await Notification.requestPermission();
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
      onChange?.(sub);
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
    onChange?.(null);
  }

  if (support === null) return null;
  if (support === 'unsupported') return <p className="text-sm text-muted">{text.unsupported}</p>;
  if (support === 'needs-install') return <p className="text-sm text-muted">{text.needsInstall}</p>;
  if (support === 'denied' || state === 'denied') return <p className="text-sm text-muted">{text.denied}</p>;
  if (state === 'loading') return null;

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
