import { ImageResponse } from 'next/og';
import { monogram, parseIconFile } from '@/lib/pwa/manifest';
import { getTenant } from '@/lib/tenant/get-tenant';

/**
 * App icons, drawn per tenant: /msdesign/icons/192.png, /msdesign/icons/admin-maskable-512.png …
 *
 * - With a logo (config.logo, PNG recommended): logo centred on the brand colour.
 * - Without a logo: the name's monogram ("M&S") in the brand colours.
 * - "maskable" keeps everything inside the middle 80%, because Android crops icons into circles,
 *   squircles or squares depending on the phone.
 * - Admin icons get an "ADMIN" strip so owners can tell the two apps apart on their home screen.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ tenant: string; file: string }> }) {
  const { tenant: slug, file } = await params;
  const icon = parseIconFile(file);
  if (!icon) return new Response('Not found', { status: 404 });

  const tenant = await getTenant(slug);
  if (!tenant) return new Response('Not found', { status: 404 });

  const { size, maskable, kind } = icon;
  const { colors } = tenant.config.theme;
  const logo = tenant.config.logo
    ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/branding/${tenant.config.logo.path}`
    : null;

  const safe = maskable ? 0.62 : 0.78; // share of the icon the artwork may use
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
          // eslint-disable-next-line @next/next/no-img-element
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
              background: colors.bg,
              color: colors.text,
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
