import { describe, expect, it } from 'vitest';
import { carUpholstery } from '../tenant/presets';
import { applyBrand, checkLogoFile, logoPath, staleLogo } from './brand';

const TENANT = '11111111-1111-4111-8111-111111111111';
const raw = {
  ...carUpholstery.config,
  name: 'M&S design',
  logo: null,
  contact: { phone: '', email: '', address: '', city: '', hoursText: '', viber: false, whatsapp: false, mapUrl: '' },
  social: { facebook: '', instagram: '' },
};
const theme = carUpholstery.config.theme;

describe('applyBrand', () => {
  it('replaces only theme and logo and keeps the rest of the config', () => {
    const logo = { path: `${TENANT}/logo-1700000000000.png`, alt: 'M&S design' };
    const next = { ...theme, radius: 4, fontHeading: 'Oswald' };
    const result = applyBrand(raw, { theme: next, logo }, TENANT);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.config.theme).toEqual(next);
    expect(result.config.logo).toEqual(logo);
    expect(result.config.booking).toEqual(raw.booking);
    expect(result.config.name).toBe('M&S design');
  });

  it('rejects a logo from another tenant’s folder', () => {
    const logo = { path: '22222222-2222-4222-8222-222222222222/logo-1.png', alt: 'x' };
    expect(applyBrand(raw, { theme, logo }, TENANT)).toEqual({ ok: false, reason: 'invalid' });
  });

  it('rejects bad colours and unsafe font names', () => {
    const badColour = { ...theme, colors: { ...theme.colors, primary: 'red' } };
    const badFont = { ...theme, fontBody: "Inter'; color: red" };
    expect(applyBrand(raw, { theme: badColour, logo: null }, TENANT).ok).toBe(false);
    expect(applyBrand(raw, { theme: badFont, logo: null }, TENANT).ok).toBe(false);
  });

  it('refuses colours that are hard to read and says which pairs', () => {
    const pale = { ...theme, colors: { ...theme.colors, primary: '#BFDBFE' } };
    const result = applyBrand(raw, { theme: pale, logo: null }, TENANT);
    expect(result.ok).toBe(false);
    if (result.ok || result.reason !== 'contrast') throw new Error('expected contrast failure');
    expect(result.issues.map((i) => i.id)).toEqual(['buttonText']);
  });
});

describe('logo helpers', () => {
  it('accepts png, jpeg and webp up to 2 MB', () => {
    expect(checkLogoFile({ type: 'image/png', size: 1000 })).toBe('ok');
    expect(checkLogoFile({ type: 'image/svg+xml', size: 1000 })).toBe('type');
    expect(checkLogoFile({ type: 'image/webp', size: 3 * 1024 * 1024 })).toBe('size');
  });

  it('builds a path inside the tenant folder', () => {
    expect(logoPath(TENANT, 'image/jpeg', 42)).toBe(`${TENANT}/logo-42.jpg`);
  });

  it('only cleans up the tenant’s own replaced logo', () => {
    const old = { path: `${TENANT}/logo-1.png`, alt: 'a' };
    expect(staleLogo(old, { path: `${TENANT}/logo-2.png`, alt: 'a' }, TENANT)).toBe(old.path);
    expect(staleLogo(old, null, TENANT)).toBe(old.path);
    expect(staleLogo(old, old, TENANT)).toBeNull();
    expect(staleLogo({ path: `${TENANT}/brand.png`, alt: 'a' }, null, TENANT)).toBeNull();
  });
});
