export function urlBase64ToUint8Array(base64Url: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64Url.length % 4)) % 4);
  const base64 = (base64Url + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export type InstallPlatform = 'ios' | 'android' | 'desktop' | 'installed';

export function installPlatform(userAgent: string, standalone: boolean, maxTouchPoints = 0): InstallPlatform {
  if (standalone) return 'installed';
  const ua = userAgent.toLowerCase();
  const isIos = /iphone|ipad|ipod/.test(ua) || (ua.includes('macintosh') && maxTouchPoints > 1);
  if (isIos) return 'ios';
  if (ua.includes('android')) return 'android';
  return 'desktop';
}

export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function pushSupported(): boolean {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

const DISMISS_KEY = 'pwa-install-dismissed-at';
export const ADMIN_CARD_DISMISS_KEY = 'pwa-admin-card-dismissed-at';
const DISMISS_DAYS = 14;

export function installCardDismissed(now = Date.now(), key = DISMISS_KEY): boolean {
  try {
    const at = Number(localStorage.getItem(key) ?? 0);
    return now - at < DISMISS_DAYS * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

export function dismissInstallCard(now = Date.now(), key = DISMISS_KEY): void {
  try {
    localStorage.setItem(key, String(now));
  } catch {
  }
}
