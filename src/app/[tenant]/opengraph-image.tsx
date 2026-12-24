import { ImageResponse } from 'next/og';
import { publicStorageUrl } from '@/lib/supabase/storage-url';
import { fullAddress } from '@/lib/tenant/display';
import { getGalleryItems, getTenant } from '@/lib/tenant/get-tenant';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const TIMEOUT_MS = 5000;

async function dataUri(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    const type = res.headers.get('content-type') ?? '';
    if (!res.ok || !/^image\/(png|jpeg|webp)$/.test(type)) return null;
    return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`;
  } catch {
    return null;
  }
}

async function googleFont(family: string, text: string): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch(
      `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@700&text=${encodeURIComponent(text)}`,
      { signal: AbortSignal.timeout(TIMEOUT_MS) },
    ).then((r) => r.text());
    const url = /src: url\((.+?)\) format\('(?:opentype|truetype)'\)/.exec(css)?.[1];
    if (!url) return null;
    const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    return res.ok ? await res.arrayBuffer() : null;
  } catch {
    return null;
  }
}

export default async function OpenGraphImage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant: slug } = await params;
  const tenant = await getTenant(slug);
  if (!tenant) return new Response('Not found', { status: 404 });

  const { name, content, contact, theme, logo, features } = tenant.config;
  const items = features.gallery ? await getGalleryItems(tenant.id) : [];
  const hero = items.find((p) => p.before) ?? items[0];
  const headline = content.headline || name;
  const place = fullAddress(contact);
  const text = [name, content.eyebrow, headline, place].join(' ');
  const [photo, logoSrc, font] = await Promise.all([
    hero ? dataUri(publicStorageUrl('gallery', hero.after)) : null,
    logo ? dataUri(publicStorageUrl('branding', logo.path)) : null,
    googleFont(theme.fontHeading, text),
  ]);
  const { colors } = theme;

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: colors.ink, color: '#FFFFFF' }}>
        <div
          style={{
            width: photo ? 640 : 1200,
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: 64,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            {logoSrc ? (
              <img src={logoSrc} alt="" width={72} height={72} style={{ objectFit: 'contain', borderRadius: 12, background: '#FFFFFF' }} />
            ) : null}
            <div style={{ fontSize: 36, fontWeight: 700 }}>{name}</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {content.eyebrow ? <div style={{ fontSize: 28, color: '#DBEAFE' }}>{content.eyebrow}</div> : null}
            <div style={{ fontSize: photo ? 60 : 76, fontWeight: 700, lineHeight: 1.05, letterSpacing: '-0.02em' }}>{headline}</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 26, color: '#DBEAFE' }}>
            <div style={{ width: 48, height: 6, borderRadius: 3, background: colors.primary }} />
            {place}
          </div>
        </div>
        {photo ? <img src={photo} alt="" width={560} height={630} style={{ objectFit: 'cover' }} /> : null}
      </div>
    ),
    { ...size, fonts: font ? [{ name: theme.fontHeading, data: font, weight: 700, style: 'normal' }] : undefined },
  );
}
