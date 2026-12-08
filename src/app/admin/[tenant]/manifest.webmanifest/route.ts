import { buildManifest } from '@/lib/pwa/manifest';
import { getTenant } from '@/lib/tenant/get-tenant';

/** /admin/msdesign/manifest.webmanifest: the owners' app ("M&S design admin"). */
export async function GET(_request: Request, { params }: { params: Promise<{ tenant: string }> }) {
  const { tenant: slug } = await params;
  const tenant = await getTenant(slug);
  if (!tenant) return new Response('Not found', { status: 404 });

  const manifest = buildManifest(tenant.config, { slug, basePath: '', kind: 'admin' });
  return Response.json(manifest, {
    headers: { 'Content-Type': 'application/manifest+json', 'Cache-Control': 'public, max-age=3600' },
  });
}
