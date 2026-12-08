/**
 * Small browser helpers for install and push. Pure where possible, so they can be tested in Node.
 */

/** VAPID public key (base64url) → bytes for pushManager.subscribe(). */
export function urlBase64ToUint8Array(base64Url: string): Uint8Array {
  const padding = '='.repeat((4 - (base64Url.length % 4)) % 4);
  const base64 = (base64Url + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export type InstallPlatform = 'ios' | 'android' | 'desktop' | 'installed';

/**
 * How to offer installation:
 *  ios      → show "Share → Add to Home Screen" steps (iPhone has no install prompt)
 *  android  → our own button that calls the saved beforeinstallprompt event
 *  desktop  → same as android on Chrome/Edge; we keep it quiet on desktop by default
 *  installed→ already running from the home screen, show nothing
 */
export function installPlatform(userAgent: string, standalone: boolean, maxTouchPoints = 0): InstallPlatform {
  if (standalone) return 'installed';
  const ua = userAgent.toLowerCase();
  // iPadOS 13+ pretends to be a Mac; touch support gives it away.
  const isIos = /iphone|ipad|ipod/.test(ua) || (ua.includes('macintosh') && maxTouchPoints > 1);
  if (isIos) return 'ios';
  if (ua.includes('android')) return 'android';
  return 'desktop';
}

/** True when the page runs as an installed app (home screen), on any platform. */
export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    // Safari on iOS
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** Push needs: service worker + PushManager + Notification. On iPhone only inside the installed app. */
export function pushSupported(): boolean {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

const DISMISS_KEY = 'pwa-install-dismissed-at';
const DISMISS_DAYS = 14;

/** The install card stays hidden for two weeks after "Ne sada". localStorage can throw (private mode). */
export function installCardDismissed(now = Date.now()): boolean {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY) ?? 0);
    return now - at < DISMISS_DAYS * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

export function dismissInstallCard(now = Date.now()): void {
  try {
    localStorage.setItem(DISMISS_KEY, String(now));
  } catch {
    /* ignore */
  }
}
