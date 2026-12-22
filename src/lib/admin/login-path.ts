const SLUG_RE = /^[a-z0-9-]+$/;

export function tenantLoginPath(slug: unknown): string {
  return typeof slug === 'string' && SLUG_RE.test(slug) && slug !== 'login' ? `/admin/${slug}/login` : '/admin/login';
}

export function loginRedirectFor(pathname: string): string | null {
  const [, first, slug, page] = pathname.split('/');
  if (first !== 'admin' || !slug || slug === 'login' || page === 'login') return null;
  return `${tenantLoginPath(slug)}?next=${encodeURIComponent(pathname)}`;
}
