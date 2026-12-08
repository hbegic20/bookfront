import { NextResponse, type NextRequest } from 'next/server';
import { isPlatformHost, normalizeHost, rewritePathForDomain } from './lib/tenant/resolve';

/**
 * Custom domains → tenant path.
 * msdesign.ba/book  is served by  /msdesign/book  internally (URL in the browser stays the same).
 *
 * Next.js 16 calls this file `proxy.ts` with an exported `proxy` function.
 * On Next.js 15 or older, rename the file to `middleware.ts` and the function to `middleware`.
 * On Netlify it runs as an Edge Function, so it only uses fetch (no Node APIs).
 */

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

export async function proxy(request: NextRequest) {
  const host = request.headers.get('host');
  if (!host || isPlatformHost(host, PLATFORM_HOSTS)) return NextResponse.next();

  const slug = await slugForDomain(normalizeHost(host));
  if (!slug) return new NextResponse('Unknown domain', { status: 404 });

  const target = rewritePathForDomain(request.nextUrl.pathname, slug);
  if (!target) return NextResponse.next(); // admin, offline page, or already prefixed
  const url = request.nextUrl.clone();
  url.pathname = target;
  return NextResponse.rewrite(url);
}

export const config = {
  // Skip Next internals and every path with a file extension (sw.js, manifest.webmanifest,
  // icons/192.png…). Those are served from their real paths on every host.
  matcher: ['/((?!_next/|api/|.*\\.[a-zA-Z0-9]+$).*)'],
};
