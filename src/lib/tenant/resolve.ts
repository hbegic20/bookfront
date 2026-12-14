export const RESERVED_SEGMENTS = new Set([
  'admin',
  'api',
  'auth',
  'offline',
  '_next',
  'favicon.ico',
  'robots.txt',
  'sitemap.xml',
  'sw.js',
]);

export const PLATFORM_HOSTS = (process.env.PLATFORM_HOSTS ?? '').split(',').filter(Boolean);

export const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;

export function normalizeHost(host: string | null | undefined): string {
  return (host ?? '').toLowerCase().replace(/:\d+$/, '').replace(/^www\./, '');
}

export function isPlatformHost(host: string, platformHosts: string[]): boolean {
  const h = normalizeHost(host);
  return (
    h === 'localhost' ||
    h === '127.0.0.1' ||
    h.endsWith('.netlify.app') ||
    platformHosts.some((p) => h === normalizeHost(p))
  );
}

export function slugFromPath(pathname: string): string | null {
  const first = pathname.split('/').filter(Boolean)[0];
  if (!first || RESERVED_SEGMENTS.has(first) || !SLUG_RE.test(first)) return null;
  return first;
}

export function rewritePathForDomain(pathname: string, slug: string): string | null {
  const first = pathname.split('/').filter(Boolean)[0];
  if (first === slug) return null;
  if (first && RESERVED_SEGMENTS.has(first)) return null;
  return `/${slug}${pathname === '/' ? '' : pathname}`;
}

export function tenantBasePath(host: string | null | undefined, slug: string, platformHosts: string[]): string {
  return isPlatformHost(normalizeHost(host), platformHosts) ? `/${slug}` : '';
}
