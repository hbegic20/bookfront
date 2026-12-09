import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { isPlatformHost, normalizeHost, rewritePathForDomain } from './lib/tenant/resolve';

const PLATFORM_HOSTS = (process.env.PLATFORM_HOSTS ?? '').split(',').filter(Boolean);
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const cache = new Map<string, { slug: string | null; expires: number }>();
const TTL_MS = 5 * 60 * 1000;

async function slugForDomain(domain: string): Promise<string | null> {
  const hit = cache.get(domain);
  if (hit && hit.expires > Date.now()) return hit.slug;

  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/tenant_slug_for_domain`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ p_domain: domain }),
  });
  const slug = res.ok ? ((await res.json()) as string | null) : null;
  cache.set(domain, { slug, expires: Date.now() + TTL_MS });
  return slug;
}

async function refreshSession(request: NextRequest): Promise<NextResponse> {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const [, first, slug] = request.nextUrl.pathname.split('/');
  if (!user && first === 'admin' && slug && slug !== 'login') {
    const url = request.nextUrl.clone();
    url.pathname = '/admin/login';
    url.search = `?next=${encodeURIComponent(request.nextUrl.pathname)}`;
    return NextResponse.redirect(url);
  }
  return response;
}

export async function proxy(request: NextRequest) {
  const first = request.nextUrl.pathname.split('/')[1];
  if (first === 'admin' || first === 'auth') return refreshSession(request);

  const host = request.headers.get('host');
  if (!host || isPlatformHost(host, PLATFORM_HOSTS)) return NextResponse.next();

  const slug = await slugForDomain(normalizeHost(host));
  if (!slug) return new NextResponse('Unknown domain', { status: 404 });

  const target = rewritePathForDomain(request.nextUrl.pathname, slug);
  if (!target) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = target;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ['/((?!_next/|api/|.*\\.[a-zA-Z0-9]+$).*)'],
};
