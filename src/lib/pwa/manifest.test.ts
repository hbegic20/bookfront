import { describe, expect, it } from 'vitest';
import { barber, carUpholstery } from '../tenant/presets';
import { buildManifest, iconLayout, iconPath, iconVersion, monogram, parseIconFile, shortName } from './manifest';

const ms = { ...carUpholstery.config, name: 'M&S design', logo: null };
const ostrica = { ...barber.config, name: 'Oštrica', logo: null };
const v = iconVersion(ms);

describe('buildManifest', () => {
  it('uses the tenant path on the platform host', () => {
    const m = buildManifest(ms, { slug: 'msdesign', basePath: '/msdesign', kind: 'public' });
    expect(m.name).toBe('M&S design');
    expect(m.start_url).toBe('/msdesign?source=pwa');
    expect(m.scope).toBe('/msdesign');
    expect(m.id).toBe('/msdesign');
    expect(m.theme_color).toBe('#FFFFFF');
    expect(m.background_color).toBe('#FFFFFF');
    expect(m.shortcuts[0]?.url).toBe('/msdesign/book');
  });

  it('uses the root on the tenant’s own domain, but keeps the same id', () => {
    const m = buildManifest(ms, { slug: 'msdesign', basePath: '', kind: 'public' });
    expect(m.start_url).toBe('/?source=pwa');
    expect(m.scope).toBe('/');
    expect(m.id).toBe('/msdesign');
    expect(m.shortcuts[0]?.url).toBe('/book');
    expect(m.icons[0]?.src).toBe(`/msdesign/icons/192.png?v=${v}`);
  });

  it('makes a separate admin app', () => {
    const m = buildManifest(ms, { slug: 'msdesign', basePath: '', kind: 'admin' });
    expect(m.name).toBe('M&S design admin');
    expect(m.short_name).toBe('M&S admin');
    expect(m.start_url).toBe('/admin/msdesign?source=pwa');
    expect(m.scope).toBe('/admin/msdesign');
    expect(m.icons.map((i) => i.src)).toEqual([
      `/msdesign/icons/admin-192.png?v=${v}`,
      `/msdesign/icons/admin-512.png?v=${v}`,
      `/msdesign/icons/admin-maskable-512.png?v=${v}`,
    ]);
  });

  it('keeps the start page and shortcuts inside the scope', () => {
    const variants = [
      { slug: 'msdesign', basePath: '/msdesign', kind: 'public' },
      { slug: 'msdesign', basePath: '', kind: 'public' },
      { slug: 'msdesign', basePath: '', kind: 'admin' },
    ] as const;
    for (const opts of variants) {
      const m = buildManifest(ms, opts);
      for (const url of [m.start_url, ...m.shortcuts.map((s) => s.url)]) {
        expect(new URL(url, 'https://x.test').pathname.startsWith(m.scope)).toBe(true);
      }
    }
  });

  it('includes a maskable icon for Android', () => {
    const m = buildManifest(ostrica, { slug: 'ostrica', basePath: '/ostrica', kind: 'public' });
    expect(m.icons.filter((i) => i.purpose === 'maskable')).toHaveLength(1);
    expect(m.background_color).toBe('#FFFFFF');
  });
});

describe('icon helpers', () => {
  it('round-trips icon file names', () => {
    expect(parseIconFile('192.png')).toEqual({ kind: 'public', maskable: false, size: 192 });
    expect(parseIconFile('admin-maskable-512.png')).toEqual({ kind: 'admin', maskable: true, size: 512 });
    expect(parseIconFile('180.png')).toEqual({ kind: 'public', maskable: false, size: 180 });
    expect(iconPath('ostrica', 'admin', 512, true)).toBe('/ostrica/icons/admin-maskable-512.png');
  });

  it('rejects unknown sizes and names', () => {
    expect(parseIconFile('999.png')).toBe(null);
    expect(parseIconFile('../../etc.png')).toBe(null);
    expect(parseIconFile('192.jpg')).toBe(null);
  });

  it('builds a monogram for logo-less tenants', () => {
    expect(monogram('M&S design')).toBe('M&S');
    expect(monogram('Oštrica')).toBe('O');
    expect(monogram('Auto Sjaj Sarajevo')).toBe('AS');
  });

  it('keeps home-screen names short', () => {
    expect(shortName('M&S design')).toBe('M&S design');
    expect(shortName('Auto tapetarija Hodžić')).toBe('Auto');
  });
});

describe('iconVersion', () => {
  it('changes when the logo or icon colours change, not for other theme values', () => {
    const withLogo = { ...ms, logo: { path: 't/logo-1.png', alt: 'M&S' } };
    const newPrimary = { ...ms, theme: { ...ms.theme, colors: { ...ms.theme.colors, primary: '#B91C1C' } } };
    const newRadius = { ...ms, theme: { ...ms.theme, radius: 2 } };
    expect(iconVersion(withLogo)).not.toBe(v);
    expect(iconVersion(newPrimary)).not.toBe(v);
    expect(iconVersion(newRadius)).toBe(v);
  });

  it('is appended to the icon path as a query', () => {
    expect(iconPath('ostrica', 'public', 192, false, 'abc')).toBe('/ostrica/icons/192.png?v=abc');
  });
});

describe('iconLayout', () => {
  it('keeps maskable icons inside the smaller safe zone', () => {
    expect(iconLayout(512, 'M&S design', false)).toEqual({ inner: 399, text: 'M&S', fontSize: 215 });
    expect(iconLayout(512, 'M&S design', true)).toEqual({ inner: 317, text: 'M&S', fontSize: 170 });
  });
});
