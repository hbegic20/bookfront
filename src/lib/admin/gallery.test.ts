import { describe, expect, it } from 'vitest';
import { barber, carUpholstery } from '../tenant/presets';
import { applyGalleryVisibility, captionSchema, checkPhotoFile, fitWithin, galleryFileKey, galleryPath, isGalleryKey, withGallerySection } from './gallery';

const TENANT = '11111111-1111-4111-8111-111111111111';
const raw = (config: typeof barber.config) => ({
  ...config,
  name: 'Test',
  contact: { phone: '', email: '', address: '', city: '', hoursText: '', viber: false, whatsapp: false, mapUrl: '' },
  social: { facebook: '', instagram: '' },
});

describe('photo files', () => {
  it('accepts common photo types up to 25 MB', () => {
    expect(checkPhotoFile({ type: 'image/jpeg', size: 8_000_000 })).toBe('ok');
    expect(checkPhotoFile({ type: 'image/gif', size: 1000 })).toBe('type');
    expect(checkPhotoFile({ type: 'image/png', size: 30 * 1024 * 1024 })).toBe('size');
  });

  it('scales the long side down to 2000 px and never up', () => {
    expect(fitWithin(4032, 3024)).toEqual({ width: 2000, height: 1500 });
    expect(fitWithin(3000, 4000)).toEqual({ width: 1500, height: 2000 });
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
  });

  it('builds paths inside the tenant folder and checks keys', () => {
    expect(galleryPath(TENANT, '1734000000000', 'before')).toBe(`${TENANT}/1734000000000-before.jpg`);
    expect(isGalleryKey('1734000000000')).toBe(true);
    expect(isGalleryKey('../other')).toBe(false);
    expect(isGalleryKey('')).toBe(false);
  });

  it('reads the exact key back from a file name', () => {
    expect(galleryFileKey('a-after.jpg')).toBe('a');
    expect(galleryFileKey('a-b-before.webp')).toBe('a-b');
    expect(galleryFileKey('notes.txt')).toBeNull();
  });
});

describe('captions', () => {
  it('trims captions and allows up to 120 characters', () => {
    expect(captionSchema.parse('  Golf 7 – presvlačenje sjedišta  ')).toBe('Golf 7 – presvlačenje sjedišta');
    expect(captionSchema.parse('')).toBe('');
    expect(captionSchema.safeParse('x'.repeat(121)).success).toBe(false);
  });
});

describe('gallery visibility', () => {
  it('turns the gallery on and places the section after the services', () => {
    const result = applyGalleryVisibility(raw(barber.config), true);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect((result.config.features as { gallery: boolean }).gallery).toBe(true);
    expect(result.config.sections).toEqual(['hero', 'stats', 'priceList', 'team', 'gallery', 'reviews', 'cta', 'contact']);
  });

  it('turns it off without touching the section list', () => {
    const result = applyGalleryVisibility(raw(carUpholstery.config), false);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect((result.config.features as { gallery: boolean }).gallery).toBe(false);
    expect(result.config.sections).toEqual(carUpholstery.config.sections);
  });

  it('falls back to before cta/contact, then to the end', () => {
    expect(withGallerySection(['hero', 'cta', 'contact'])).toEqual(['hero', 'gallery', 'cta', 'contact']);
    expect(withGallerySection(['hero'])).toEqual(['hero', 'gallery']);
  });
});
