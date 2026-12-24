import { describe, expect, it } from 'vitest';
import { barber, carUpholstery } from '../tenant/presets';
import { applyContact, applyContent, withContentSections } from './content';

const raw = {
  ...carUpholstery.config,
  name: 'M&S design',
  logo: null,
  sections: ['hero', 'process', 'services', 'gallery', 'cta', 'contact'],
  contact: { phone: '', email: '', address: '', city: '', hoursText: '', viber: false, whatsapp: false, mapUrl: '' },
  social: { facebook: '', instagram: '' },
};

const empty = { eyebrow: '', headline: '', subheadline: '', stats: [], reviews: [], reviewsUrl: '' };

describe('applyContent', () => {
  it('replaces only content and keeps the rest of the config', () => {
    const result = applyContent(raw, { ...empty, headline: '  Nova unutrašnjost.  ', eyebrow: 'Tapetarija' });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.content.headline).toBe('Nova unutrašnjost.');
    expect(result.config.theme).toEqual(raw.theme);
    expect(result.config.booking).toEqual(raw.booking);
    expect(result.config.sections).toEqual(raw.sections);
  });

  it('turns on the stats and reviews sections when they get content', () => {
    const result = applyContent(raw, {
      ...empty,
      stats: [{ value: '12', label: 'godina iskustva' }],
      reviews: [{ quote: 'Kao nov auto.', author: 'Amer', detail: '' }],
      reviewsUrl: 'https://g.page/r/example',
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.config.sections).toEqual(['hero', 'stats', 'process', 'services', 'gallery', 'reviews', 'cta', 'contact']);
  });

  it('rejects empty rows, too many items, overlong text and bad links', () => {
    expect(applyContent(raw, { ...empty, stats: [{ value: '', label: 'x' }] }).ok).toBe(false);
    expect(applyContent(raw, { ...empty, stats: Array(5).fill({ value: '1', label: 'x' }) }).ok).toBe(false);
    expect(applyContent(raw, { ...empty, reviews: [{ quote: 'x'.repeat(401), author: 'A', detail: '' }] }).ok).toBe(false);
    expect(applyContent(raw, { ...empty, reviewsUrl: 'javascript:alert(1)' }).ok).toBe(false);
    expect(applyContent(raw, { ...empty, reviewsUrl: 'not a url' }).ok).toBe(false);
    expect(applyContent(raw, 'nope').ok).toBe(false);
  });
});

describe('withContentSections', () => {
  it('keeps sections that are already there', () => {
    const content = { stats: [{ value: '1', label: 'x' }], reviews: [{ quote: 'q', author: 'a', detail: '' }] };
    expect(withContentSections(barber.config.sections, content)).toEqual(barber.config.sections);
  });

  it('adds reviews at the end when there is no cta or contact', () => {
    expect(withContentSections(['hero', 'services'], { stats: [], reviews: [{ quote: 'q', author: 'a', detail: '' }] })).toEqual([
      'hero',
      'services',
      'reviews',
    ]);
  });
});

describe('applyContact', () => {
  const contact = { phone: ' +387 61 234 567 ', viber: true, whatsapp: false, address: 'Titova 1', city: 'Sarajevo', mapUrl: '' };

  it('saves trimmed contact details and keeps the email', () => {
    const result = applyContact({ ...raw, contact: { ...raw.contact, email: 'info@example.ba' } }, contact);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.config.contact).toMatchObject({ phone: '+387 61 234 567', viber: true, city: 'Sarajevo', email: 'info@example.ba' });
  });

  it('refuses a map link that is not a web address', () => {
    expect(applyContact(raw, { ...contact, mapUrl: 'javascript:alert(1)' }).ok).toBe(false);
  });
});
