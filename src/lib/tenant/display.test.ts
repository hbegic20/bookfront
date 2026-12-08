import { describe, expect, it } from 'vitest';
import { barber, carUpholstery } from './presets';
import { galleryPairs, linkableSections, mapHref, priceLabel, splitHeadline, telHref } from './display';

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

describe('galleryPairs', () => {
  it('pairs before/after files by name and ignores unmatched files', () => {
    expect(galleryPairs(['10-after.jpg', '2-before.webp', '2-after.webp', '10-before.JPG', 'solo-before.png', 'notes.txt'])).toEqual([
      { key: '2', before: '2-before.webp', after: '2-after.webp' },
      { key: '10', before: '10-before.JPG', after: '10-after.jpg' },
    ]);
  });
});

describe('linkableSections', () => {
  it('keeps sections worth a link, in config order', () => {
    expect(linkableSections({ ...carUpholstery.config })).toEqual(['process', 'services', 'gallery', 'contact']);
    expect(linkableSections({ ...barber.config })).toEqual(['priceList', 'team', 'contact']);
  });

  it('drops the gallery when the feature is off', () => {
    const config = { ...carUpholstery.config, features: { ...carUpholstery.config.features, gallery: false } };
    expect(linkableSections(config)).not.toContain('gallery');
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
