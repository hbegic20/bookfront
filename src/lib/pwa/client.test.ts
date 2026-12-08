import { describe, expect, it } from 'vitest';
import { installPlatform, urlBase64ToUint8Array } from './client';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1';
const IPAD = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15';
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

describe('installPlatform', () => {
  it('recognises iPhone, iPad (desktop mode) and Android', () => {
    expect(installPlatform(IPHONE, false)).toBe('ios');
    expect(installPlatform(IPAD, false, 5)).toBe('ios');
    expect(installPlatform(IPAD, false, 0)).toBe('desktop'); // a real Mac
    expect(installPlatform(ANDROID, false)).toBe('android');
  });

  it('shows nothing once installed', () => {
    expect(installPlatform(IPHONE, true)).toBe('installed');
  });
});

describe('urlBase64ToUint8Array', () => {
  it('decodes base64url without padding', () => {
    // "hello?" in base64 is "aGVsbG8/", base64url without padding is "aGVsbG8_"
    expect(Array.from(urlBase64ToUint8Array('aGVsbG8_'))).toEqual([104, 101, 108, 108, 111, 63]);
    expect(Array.from(urlBase64ToUint8Array('AQ'))).toEqual([1]);
  });
});
