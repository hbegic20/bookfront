import { ImageResponse } from 'next/og';
import { monogram, parseIconFile } from '@/lib/pwa/manifest';
import { publicStorageUrl } from '@/lib/supabase/storage-url';
import { getTenant } from '@/lib/tenant/get-tenant';

async function logoDataUri(path: string): Promise<string | null> {
  try {
    const res = await fetch(publicStorageUrl('branding', path), { signal: AbortSignal.timeout(5000) });
    const type = res.headers.get('content-type') ?? '';
    if (!res.ok || !/^image\/(png|jpeg|webp)$/.test(type)) return null;
    return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`;
  } catch {
    return null;
  }
}

export async function GET(_request: Request, { params }: { params: Promise<{ tenant: string; file: string }> }) {
  const { tenant: slug, file } = await params;
  const icon = parseIconFile(file);
  if (!icon) return new Response('Not found', { status: 404 });

  const tenant = await getTenant(slug);
  if (!tenant) return new Response('Not found', { status: 404 });

  const { size, maskable, kind } = icon;
  const { colors } = tenant.config.theme;
  const logo = tenant.config.logo ? await logoDataUri(tenant.config.logo.path) : null;

  const safe = maskable ? 0.62 : 0.78;
  const text = monogram(tenant.config.name);
  const fontSize = Math.round((size * safe) / Math.max(1.6, text.length * 0.62));

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: colors.primary,
          color: colors.primaryText,
          position: 'relative',
        }}
      >
        {logo ? (
          <img src={logo} alt="" width={Math.round(size * safe)} height={Math.round(size * safe)} style={{ objectFit: 'contain' }} />
        ) : (
          <div style={{ fontSize, fontWeight: 700, letterSpacing: '-0.03em', display: 'flex' }}>{text}</div>
        )}
        {kind === 'admin' ? (
          <div
            style={{
              position: 'absolute',
              bottom: Math.round(size * (maskable ? 0.14 : 0.07)),
              fontSize: Math.round(size * 0.09),
              fontWeight: 700,
              letterSpacing: '0.12em',
              padding: `${Math.round(size * 0.012)}px ${Math.round(size * 0.04)}px`,
              borderRadius: Math.round(size * 0.03),
              background: colors.primaryText,
              color: colors.primary,
              display: 'flex',
            }}
          >
            ADMIN
          </div>
        ) : null}
      </div>
    ),
    {
      width: size,
      height: size,
      headers: { 'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800' },
    },
  );
}
