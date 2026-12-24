import { describe, expect, it } from 'vitest';
import { barber, carUpholstery } from './presets';
import {
  galleryItems,
  galleryMeta,
  galleryTitle,
  linkableSections,
  mapHref,
  priceLabel,
  shownSections,
  splitHeadline,
  telHref,
  viberHref,
} from './display';

describe('splitHeadline', () => {
  it('highlights the part after the last comma', () => {
    expect(splitHeadline('Unutrašnjost vašeg auta, kao nova.')).toEqual(['Unutrašnjost vašeg auta, ', 'kao nova.']);
  });

  it('highlights the last two words when there is no comma', () => {
    expect(splitHeadline('Šišanje bez čekanja u redu.')).toEqual(['Šišanje bez čekanja ', 'u redu.']);
  });

  it('highlights a short headline as a whole', () => {
    expect(splitHeadline('Dobro došli')).toEqual(['', 'Dobro došli']);
  });
});

describe('priceLabel', () => {
  it('formats exact, from, range and on-request prices', () => {
    expect(priceLabel(30, 30, 'BAM', 'bs')).toEqual({ kind: 'exact', price: '30\u00a0KM' });
    expect(priceLabel(30, null, 'BAM', 'bs')).toEqual({ kind: 'from', price: '30\u00a0KM' });
    expect(priceLabel(150, 300, 'BAM', 'bs')).toEqual({ kind: 'range', from: '150\u00a0KM', to: '300\u00a0KM' });
    expect(priceLabel(null, null, 'BAM', 'bs')).toEqual({ kind: 'onRequest' });
    expect(priceLabel(450.5, 450.5, 'BAM', 'bs')).toEqual({ kind: 'exact', price: '450,50\u00a0KM' });
  });
});

describe('galleryItems', () => {
  it('pairs before/after files by name, newest key first, and ignores unmatched files', () => {
    expect(galleryItems(['10-after.jpg', '2-before.webp', '2-after.webp', '10-before.JPG', 'solo-before.png', 'notes.txt'])).toEqual([
      { key: '10', before: '10-before.JPG', after: '10-after.jpg' },
      { key: '2', before: '2-before.webp', after: '2-after.webp' },
    ]);
  });

  it('keeps a single work photo without a before photo', () => {
    expect(galleryItems(['1734000000000-after.jpg', '3-before.jpg', '3-after.jpg'])).toEqual([
      { key: '1734000000000', before: null, after: '1734000000000-after.jpg' },
      { key: '3', before: '3-before.jpg', after: '3-after.jpg' },
    ]);
  });
});

describe('shownSections', () => {
  const data = { galleryItems: 2, videos: 0, services: 4, staff: 3 };

  it('keeps sections that have something to show, in config order', () => {
    expect(shownSections(carUpholstery.config, data)).toEqual(['hero', 'services', 'gallery', 'process', 'cta', 'contact']);
    expect(shownSections(barber.config, data)).toEqual(['hero', 'priceList', 'team', 'cta', 'contact']);
  });

  it('hides the gallery without photo pairs or when the feature is off', () => {
    expect(shownSections(carUpholstery.config, { ...data, galleryItems: 0 })).not.toContain('gallery');
    const off = { ...carUpholstery.config, features: { ...carUpholstery.config.features, gallery: false } };
    expect(shownSections(off, data)).not.toContain('gallery');
  });

  it('shows videos only when the section is on and has videos', () => {
    const off = { ...carUpholstery.config, sections: carUpholstery.config.sections.filter((s) => s !== 'videos') };
    expect(shownSections(carUpholstery.config, data)).not.toContain('videos');
    expect(shownSections(carUpholstery.config, { ...data, videos: 3 })).toContain('videos');
    expect(shownSections(off, { ...data, videos: 3 })).not.toContain('videos');
  });

  it('hides services, price list and team without rows', () => {
    expect(shownSections(carUpholstery.config, { ...data, services: 0 })).not.toContain('services');
    const shown = shownSections(barber.config, { ...data, services: 0, staff: 0 });
    expect(shown).not.toContain('priceList');
    expect(shown).not.toContain('team');
  });

  it('shows stats and reviews once they have content', () => {
    const filled = {
      ...carUpholstery.config,
      content: {
        ...carUpholstery.config.content,
        stats: [{ value: '12', label: 'godina' }],
        reviews: [{ quote: 'Odlično.', author: 'A. B.', detail: '' }],
      },
    };
    expect(shownSections(filled, data)).toEqual(['hero', 'stats', 'services', 'gallery', 'process', 'reviews', 'cta', 'contact']);
  });
});

describe('linkableSections', () => {
  it('keeps sections worth a link, in order', () => {
    expect(linkableSections(['hero', 'process', 'services', 'stats', 'gallery', 'reviews', 'cta', 'contact'])).toEqual([
      'process',
      'services',
      'gallery',
      'reviews',
      'contact',
    ]);
  });
});

describe('contact links', () => {
  it('builds tel and map links', () => {
    expect(telHref('+387 61 123 456')).toBe('tel:+38761123456');
    expect(mapHref({ address: 'Titova 1', city: 'Sarajevo', mapUrl: '' })).toBe(
      'https://www.google.com/maps/search/?api=1&query=Titova%201%2C%20Sarajevo',
    );
    expect(mapHref({ address: '', city: '', mapUrl: 'https://maps.app.goo.gl/x' })).toBe('https://maps.app.goo.gl/x');
    expect(mapHref({ address: '', city: '', mapUrl: '' })).toBe('');
  });
});

describe('viberHref', () => {
  it('opens a Viber chat with the international number', () => {
    expect(viberHref('+387 61 234-567')).toBe('viber://chat?number=%2B38761234567');
  });
});

describe('gallery captions', () => {
  const empty = { caption: '', car: '', service: '', duration: '' };

  it('uses the car as the title and lists service and duration', () => {
    const d = { ...empty, car: 'Passat CC', service: 'Presvlačenje sjedišta', duration: '3 dana' };
    expect(galleryTitle(d)).toBe('Passat CC');
    expect(galleryMeta(d)).toEqual(['Presvlačenje sjedišta', '3 dana']);
  });

  it('falls back to the free caption and leaves out missing values', () => {
    const d = { ...empty, caption: 'Kompletna unutrašnjost' };
    expect(galleryTitle(d)).toBe('Kompletna unutrašnjost');
    expect(galleryMeta(d)).toEqual([]);
  });

  it('does not repeat the service when it is the title', () => {
    const d = { ...empty, service: 'Zamjena neba' };
    expect(galleryTitle(d)).toBe('Zamjena neba');
    expect(galleryMeta(d)).toEqual([]);
  });
});
