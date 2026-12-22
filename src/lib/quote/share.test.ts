import { describe, expect, it } from 'vitest';
import { internationalPhone, shareLinks } from './share';

describe('internationalPhone', () => {
  it('turns local Bosnian numbers into international ones for WhatsApp', () => {
    expect(internationalPhone('061 123 456')).toBe('38761123456');
    expect(internationalPhone('+387 61 123-456')).toBe('38761123456');
    expect(internationalPhone('0038761123456')).toBe('38761123456');
    expect(internationalPhone('38761123456')).toBe('38761123456');
  });
});

describe('shareLinks', () => {
  it('builds Viber, WhatsApp and SMS links to the customer with the encoded message', () => {
    const links = shareLinks('061 123 456', 'Ponuda: 450 KM & 2 dana');
    expect(links.whatsapp).toBe('https://wa.me/38761123456?text=Ponuda%3A%20450%20KM%20%26%202%20dana');
    expect(links.sms).toBe('sms:061123456?&body=Ponuda%3A%20450%20KM%20%26%202%20dana');
    expect(links.viber).toBe('viber://chat?number=%2B38761123456&draft=Ponuda%3A%20450%20KM%20%26%202%20dana');
  });
});
