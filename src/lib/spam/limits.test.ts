import { describe, expect, it } from 'vitest';
import { clientIp, isHoneypotFilled } from './limits';

const headers = (values: Record<string, string>) => new Headers(values);

describe('clientIp', () => {
  it("prefers Netlify's client IP header", () => {
    expect(clientIp(headers({ 'x-nf-client-connection-ip': '203.0.113.7', 'x-forwarded-for': '10.0.0.1' }))).toBe('203.0.113.7');
  });

  it('falls back to the first x-forwarded-for entry', () => {
    expect(clientIp(headers({ 'x-forwarded-for': ' 198.51.100.4 , 10.0.0.1' }))).toBe('198.51.100.4');
  });

  it('returns null when no client IP is known', () => {
    expect(clientIp(headers({}))).toBeNull();
    expect(clientIp(headers({ 'x-forwarded-for': '' }))).toBeNull();
  });
});

describe('isHoneypotFilled', () => {
  it('flags any text in the hidden field', () => {
    expect(isHoneypotFilled('https://spam.example')).toBe(true);
  });

  it('lets empty or missing values through', () => {
    expect(isHoneypotFilled('')).toBe(false);
    expect(isHoneypotFilled('   ')).toBe(false);
    expect(isHoneypotFilled(undefined)).toBe(false);
  });
});
