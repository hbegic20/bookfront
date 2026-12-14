import { buildManifest } from '@/lib/pwa/manifest';
import { getTenant } from '@/lib/tenant/get-tenant';
import { PLATFORM_HOSTS, tenantBasePath } from '@/lib/tenant/resolve';

export async function GET(request: Request, { params }: { params: Promise<{ tenant: string }> }) {
  const { tenant: slug } = await params;
  const tenant = await getTenant(slug);
  if (!tenant) return new Response('Not found', { status: 404 });

  const basePath = tenantBasePath(request.headers.get('host'), slug, PLATFORM_HOSTS);
  const manifest = buildManifest(tenant.config, { slug, basePath, kind: 'public' });

  return Response.json(manifest, {
    headers: {
      'Content-Type': 'application/manifest+json',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
