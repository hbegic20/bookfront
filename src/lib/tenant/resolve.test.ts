import { describe, expect, it } from 'vitest';
import { isPlatformHost, normalizeHost, rewritePathForDomain, slugFromPath, tenantBasePath } from './resolve';

describe('tenant resolution', () => {
  it('normalizes hosts', () => {
    expect(normalizeHost('WWW.MSDesign.ba:443')).toBe('msdesign.ba');
  });

  it('treats netlify, localhost and the app domain as platform hosts', () => {
    const platform = ['app.example.com'];
    expect(isPlatformHost('localhost:3000', platform)).toBe(true);
    expect(isPlatformHost('booking-platform.netlify.app', platform)).toBe(true);
    expect(isPlatformHost('app.example.com', platform)).toBe(true);
    expect(isPlatformHost('msdesign.ba', platform)).toBe(false);
  });

  it('reads the slug from the first path segment', () => {
    expect(slugFromPath('/msdesign/book')).toBe('msdesign');
    expect(slugFromPath('/admin/msdesign')).toBe(null);
    expect(slugFromPath('/')).toBe(null);
    expect(slugFromPath('/Not_Valid')).toBe(null);
  });

  it('rewrites custom-domain paths once, and leaves system paths alone', () => {
    expect(rewritePathForDomain('/', 'msdesign')).toBe('/msdesign');
    expect(rewritePathForDomain('/book', 'msdesign')).toBe('/msdesign/book');
    expect(rewritePathForDomain('/msdesign/icons/192.png', 'msdesign')).toBe(null);
    expect(rewritePathForDomain('/admin/msdesign', 'msdesign')).toBe(null);
    expect(rewritePathForDomain('/offline', 'msdesign')).toBe(null);
  });

  it('gives the public base path for links, start_url and scope', () => {
    expect(tenantBasePath('localhost:3000', 'msdesign', [])).toBe('/msdesign');
    expect(tenantBasePath('msdesign.ba', 'msdesign', [])).toBe('');
  });
});
