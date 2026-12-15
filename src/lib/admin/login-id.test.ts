import { describe, expect, it } from 'vitest';
import { normalizePhone, parseLoginId } from './login-id';

describe('parseLoginId', () => {
  it('reads an email', () => {
    expect(parseLoginId('  Owner@Example.com ')).toEqual({ email: 'owner@example.com' });
  });

  it('reads a phone number', () => {
    expect(parseLoginId('061 234 567')).toEqual({ phone: '+38761234567' });
  });

  it('rejects anything else', () => {
    expect(parseLoginId('owner@')).toBeNull();
    expect(parseLoginId('owner')).toBeNull();
    expect(parseLoginId('')).toBeNull();
  });
});

describe('normalizePhone', () => {
  it('adds the country code to local numbers', () => {
    expect(normalizePhone('061/234-567')).toBe('+38761234567');
    expect(normalizePhone('062 123 4567')).toBe('+387621234567');
  });

  it('keeps international numbers', () => {
    expect(normalizePhone('+387 61 234 567')).toBe('+38761234567');
    expect(normalizePhone('00387 61 234 567')).toBe('+38761234567');
    expect(normalizePhone('+49 151 23456789')).toBe('+4915123456789');
  });

  it('uses the given country code', () => {
    expect(normalizePhone('091 234 5678', '385')).toBe('+385912345678');
  });

  it('rejects numbers without a prefix, letters and wrong lengths', () => {
    expect(normalizePhone('61234567')).toBeNull();
    expect(normalizePhone('061 abc')).toBeNull();
    expect(normalizePhone('+387')).toBeNull();
    expect(normalizePhone('+1234567890123456')).toBeNull();
  });
});
