'use client';

import { useEffect } from 'react';

/**
 * Registers /sw.js once. Put it in the tenant layout and the admin layout.
 * Skipped in development, where a caching worker makes hot reload confusing.
 * When a new version is waiting, it takes over on the next navigation.
 */
export function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;

    navigator.serviceWorker
      .register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .then((reg) => {
        reg.addEventListener('updatefound', () => {
          const next = reg.installing;
          next?.addEventListener('statechange', () => {
            if (next.state === 'installed' && navigator.serviceWorker.controller) next.postMessage('SKIP_WAITING');
          });
        });
      })
      .catch((err) => console.warn('Service worker registration failed', err));
  }, []);

  return null;
}
