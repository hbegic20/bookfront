import { buildManifest } from '@/lib/pwa/manifest';
import { getTenant } from '@/lib/tenant/get-tenant';
import { tenantBasePath } from '@/lib/tenant/resolve';

const PLATFORM_HOSTS = (process.env.PLATFORM_HOSTS ?? '').split(',').filter(Boolean);

/** /msdesign/manifest.webmanifest: the customer app of one business. */
export async function GET(request: Request, { params }: { params: Promise<{ tenant: string }> }) {
  const { tenant: slug } = await params;
  const tenant = await getTenant(slug);
  if (!tenant) return new Response('Not found', { status: 404 });

  const basePath = tenantBasePath(request.headers.get('host'), slug, PLATFORM_HOSTS);
  const manifest = buildManifest(tenant.config, { slug, basePath, kind: 'public' });

  return Response.json(manifest, {
    headers: {
      'Content-Type': 'application/manifest+json',
      // Short cache: brand changes in admin should reach phones within the hour.
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
