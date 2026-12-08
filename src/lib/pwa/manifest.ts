import type { TenantConfig } from '../tenant/schema';

/**
 * Web app manifests, one per tenant and one per tenant admin.
 * Each business installs as its own app (own name, icon, colours, scope),
 * even though they all live on the same deployment.
 *
 * Paths that physically exist on every host (manifest, icons) always use /<slug>/...
 * start_url and scope use the public base path: "" on the tenant's own domain,
 * "/<slug>" on the platform host. See tenantBasePath() in lib/tenant/resolve.ts.
 */

export type AppKind = 'public' | 'admin';

export interface ManifestOptions {
  slug: string;
  /** "" on a custom domain, "/msdesign" on the platform host. */
  basePath: string;
  kind: AppKind;
}

export interface ManifestIcon {
  src: string;
  sizes: string;
  type: 'image/png';
  purpose: 'any' | 'maskable';
}

export interface WebAppManifest {
  id: string;
  name: string;
  short_name: string;
  description: string;
  lang: string;
  start_url: string;
  scope: string;
  display: 'standalone';
  orientation: 'portrait';
  background_color: string;
  theme_color: string;
  icons: ManifestIcon[];
  shortcuts: { name: string; url: string; icons: ManifestIcon[] }[];
}

type ManifestConfig = Pick<TenantConfig, 'name' | 'theme' | 'content' | 'defaultLocale' | 'booking'>;

/** Home-screen label: iOS shows about 12 characters before cutting off. */
export function shortName(name: string, max = 12): string {
  const trimmed = name.trim();
  if (trimmed.length <= max) return trimmed;
  const firstWord = trimmed.split(/\s+/)[0] ?? trimmed;
  return firstWord.length <= max ? firstWord : `${trimmed.slice(0, max - 1)}…`;
}

/** Icon file names served by app/[tenant]/icons/[file]/route.tsx */
export function iconPath(slug: string, kind: AppKind, size: number, maskable = false): string {
  const prefix = kind === 'admin' ? 'admin-' : '';
  return `/${slug}/icons/${prefix}${maskable ? 'maskable-' : ''}${size}.png`;
}

export interface IconRequest {
  size: number;
  maskable: boolean;
  kind: AppKind;
}

const ALLOWED_SIZES = new Set([180, 192, 512]);

/** "admin-maskable-512.png" → { kind: 'admin', maskable: true, size: 512 }. Null if not a known icon. */
export function parseIconFile(file: string): IconRequest | null {
  const m = /^(admin-)?(maskable-)?(\d{3})\.png$/.exec(file);
  if (!m) return null;
  const size = Number(m[3]);
  if (!ALLOWED_SIZES.has(size)) return null;
  return { kind: m[1] ? 'admin' : 'public', maskable: Boolean(m[2]), size };
}

/** Letters drawn on generated icons when the tenant has no logo: "M&S design" → "M&S", "Oštrica" → "O". */
export function monogram(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0] ?? '?';
  if (first.length <= 3) return first.toUpperCase();
  if (words.length === 1) return first.charAt(0).toUpperCase();
  return words
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('');
}

export function buildManifest(config: ManifestConfig, opts: ManifestOptions): WebAppManifest {
  const { slug, basePath, kind } = opts;
  const isAdmin = kind === 'admin';
  const home = isAdmin ? `/admin/${slug}` : basePath || '/';
  const scope = isAdmin ? `/admin/${slug}/` : basePath ? `${basePath}/` : '/';
  const bs = config.defaultLocale === 'bs';

  const icons: ManifestIcon[] = [
    { src: iconPath(slug, kind, 192), sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: iconPath(slug, kind, 512), sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: iconPath(slug, kind, 512, true), sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ];
  const smallIcon = [icons[0]!];

  const shortcuts = isAdmin
    ? [
        { name: bs ? 'Danas' : 'Today', url: `/admin/${slug}`, icons: smallIcon },
        { name: bs ? 'Kalendar' : 'Calendar', url: `/admin/${slug}/calendar`, icons: smallIcon },
      ]
    : [{ name: bs ? 'Rezerviši termin' : 'Book now', url: `${basePath}/book`, icons: smallIcon }];

  return {
    // Stable id: changing start_url later must not create a "new" app on people's phones.
    id: isAdmin ? `/admin/${slug}` : `/${slug}`,
    name: isAdmin ? `${config.name} admin` : config.name,
    short_name: isAdmin ? shortName(`${config.name}`.split(/\s+/)[0] + ' admin') : shortName(config.name),
    description: isAdmin
      ? bs
        ? 'Rezervacije, kalendar i upiti'
        : 'Bookings, calendar and quotes'
      : config.content.subheadline,
    lang: config.defaultLocale,
    // ?source=pwa lets analytics tell installed users apart; it stays inside scope.
    start_url: `${home}${home.includes('?') ? '&' : '?'}source=pwa`,
    scope,
    display: 'standalone',
    orientation: 'portrait',
    background_color: config.theme.colors.bg,
    theme_color: config.theme.colors.bg,
    icons,
    shortcuts,
  };
}
