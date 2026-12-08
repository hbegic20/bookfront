import { describe, expect, it } from 'vitest';
import { safeAdminPath } from './safe-next';

describe('safeAdminPath', () => {
  it('keeps admin paths', () => {
    expect(safeAdminPath('/admin/msdesign')).toBe('/admin/msdesign');
    expect(safeAdminPath('/admin')).toBe('/admin');
  });

  it('rejects anything that could leave the admin or the site', () => {
    expect(safeAdminPath('https://evil.example')).toBe('/admin');
    expect(safeAdminPath('//evil.example/admin')).toBe('/admin');
    expect(safeAdminPath('/admin/../msdesign')).toBe('/admin');
    expect(safeAdminPath('/msdesign')).toBe('/admin');
    expect(safeAdminPath(null)).toBe('/admin');
  });
});
