/**
 * How a request finds its tenant.
 *
 * 1. Path:   app.example.com/msdesign/...   → slug "msdesign"   (demos, free Netlify plan)
 * 2. Domain: msdesign.ba/...                → look up tenant_domains → rewrite to /msdesign/...
 *
 * Platform hosts (your own app domain, *.netlify.app, localhost) always use the path.
 */

/** First path segments that are never tenant slugs. */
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

/** Slug from a path like "/msdesign/book" → "msdesign". */
export function slugFromPath(pathname: string): string | null {
  const first = pathname.split('/').filter(Boolean)[0];
  if (!first || RESERVED_SEGMENTS.has(first) || !SLUG_RE.test(first)) return null;
  return first;
}

/**
 * On a custom domain, which internal path serves this request?
 *   msdesign.ba/          → /msdesign
 *   msdesign.ba/book      → /msdesign/book
 *   msdesign.ba/msdesign/icons/192.png → unchanged (already prefixed)
 *   msdesign.ba/admin/... → unchanged (admin has its own routes)
 * Returns null when no rewrite is needed.
 */
export function rewritePathForDomain(pathname: string, slug: string): string | null {
  const first = pathname.split('/').filter(Boolean)[0];
  if (first === slug) return null;
  if (first && RESERVED_SEGMENTS.has(first)) return null;
  return `/${slug}${pathname === '/' ? '' : pathname}`;
}

/** The public URL prefix of a tenant: "" on its own domain, "/msdesign" on the platform host. */
export function tenantBasePath(host: string | null | undefined, slug: string, platformHosts: string[]): string {
  return isPlatformHost(normalizeHost(host), platformHosts) ? `/${slug}` : '';
}
