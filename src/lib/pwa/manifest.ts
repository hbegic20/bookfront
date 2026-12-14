import type { TenantConfig } from '../tenant/schema';

export type AppKind = 'public' | 'admin';

export interface ManifestOptions {
  slug: string;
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

type ManifestConfig = Pick<TenantConfig, 'name' | 'theme' | 'logo' | 'content' | 'defaultLocale' | 'booking'>;

export function shortName(name: string, max = 12): string {
  const trimmed = name.trim();
  if (trimmed.length <= max) return trimmed;
  const firstWord = trimmed.split(/\s+/)[0] ?? trimmed;
  return firstWord.length <= max ? firstWord : `${trimmed.slice(0, max - 1)}…`;
}

export function iconPath(slug: string, kind: AppKind, size: number, maskable = false, version = ''): string {
  const prefix = kind === 'admin' ? 'admin-' : '';
  return `/${slug}/icons/${prefix}${maskable ? 'maskable-' : ''}${size}.png${version ? `?v=${version}` : ''}`;
}

export function iconVersion(config: Pick<TenantConfig, 'name' | 'theme' | 'logo'>): string {
  const input = [config.name, config.theme.colors.primary, config.theme.colors.primaryText, config.logo?.path ?? ''].join('|');
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}

export interface IconRequest {
  size: number;
  maskable: boolean;
  kind: AppKind;
}

const ALLOWED_SIZES = new Set([180, 192, 512]);

export function parseIconFile(file: string): IconRequest | null {
  const m = /^(admin-)?(maskable-)?(\d{3})\.png$/.exec(file);
  if (!m) return null;
  const size = Number(m[3]);
  if (!ALLOWED_SIZES.has(size)) return null;
  return { kind: m[1] ? 'admin' : 'public', maskable: Boolean(m[2]), size };
}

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

export function iconLayout(size: number, name: string, maskable: boolean): { inner: number; text: string; fontSize: number } {
  const inner = Math.round(size * (maskable ? 0.62 : 0.78));
  const text = monogram(name);
  return { inner, text, fontSize: Math.round(inner / Math.max(1.6, text.length * 0.62)) };
}

export function buildManifest(config: ManifestConfig, opts: ManifestOptions): WebAppManifest {
  const { slug, basePath, kind } = opts;
  const isAdmin = kind === 'admin';
  const home = isAdmin ? `/admin/${slug}` : basePath || '/';
  const scope = isAdmin ? `/admin/${slug}/` : basePath ? `${basePath}/` : '/';
  const bs = config.defaultLocale === 'bs';

  const v = iconVersion(config);
  const icons: ManifestIcon[] = [
    { src: iconPath(slug, kind, 192, false, v), sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: iconPath(slug, kind, 512, false, v), sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: iconPath(slug, kind, 512, true, v), sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ];
  const smallIcon = [icons[0]!];

  const shortcuts = isAdmin
    ? [
        { name: bs ? 'Danas' : 'Today', url: `/admin/${slug}`, icons: smallIcon },
        { name: bs ? 'Kalendar' : 'Calendar', url: `/admin/${slug}/calendar`, icons: smallIcon },
      ]
    : [{ name: bs ? 'Rezerviši termin' : 'Book now', url: `${basePath}/book`, icons: smallIcon }];

  return {
    id: isAdmin ? `/admin/${slug}` : `/${slug}`,
    name: isAdmin ? `${config.name} admin` : config.name,
    short_name: isAdmin ? shortName(`${config.name}`.split(/\s+/)[0] + ' admin') : shortName(config.name),
    description: isAdmin
      ? bs
        ? 'Rezervacije, kalendar i upiti'
        : 'Bookings, calendar and quotes'
      : config.content.subheadline,
    lang: config.defaultLocale,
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
