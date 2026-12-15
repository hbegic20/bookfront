import { describe, expect, it } from 'vitest';
import { carUpholstery } from './presets';
import { tenantConfigSchema } from './schema';

const base = {
  ...carUpholstery.config,
  name: 'M&S design',
  contact: { phone: '', email: '', address: '', city: '', hoursText: '', viber: false, whatsapp: false, mapUrl: '' },
  social: { facebook: '', instagram: '' },
};

describe('tenant config links', () => {
  const withLinks = (mapUrl: string, facebook: string, reviewsUrl: string) => ({
    ...base,
    contact: { ...base.contact, mapUrl },
    social: { ...base.social, facebook },
    content: { ...base.content, reviewsUrl },
  });

  it('accepts http(s) links and empty values', () => {
    expect(tenantConfigSchema.safeParse(withLinks('', '', '')).success).toBe(true);
    expect(
      tenantConfigSchema.safeParse(withLinks('https://maps.app.goo.gl/x', 'https://facebook.com/ms', 'http://example.com/r')).success,
    ).toBe(true);
  });

  it.each(['javascript:alert(1)', 'data:text/html,hi', 'mailto:a@b.c', 'not a url'])('rejects %s in every link field', (bad) => {
    expect(tenantConfigSchema.safeParse(withLinks(bad, '', '')).success).toBe(false);
    expect(tenantConfigSchema.safeParse(withLinks('', bad, '')).success).toBe(false);
    expect(tenantConfigSchema.safeParse(withLinks('', '', bad)).success).toBe(false);
  });
});
