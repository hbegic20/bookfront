import { describe, expect, it } from 'vitest';
import { loginRedirectFor, tenantLoginPath } from './login-path';

describe('tenantLoginPath', () => {
  it('keeps the login inside the tenant admin app', () => {
    expect(tenantLoginPath('msdesign')).toBe('/admin/msdesign/login');
  });

  it('falls back to the shared login for anything else', () => {
    expect(tenantLoginPath(null)).toBe('/admin/login');
    expect(tenantLoginPath('')).toBe('/admin/login');
    expect(tenantLoginPath('login')).toBe('/admin/login');
    expect(tenantLoginPath('../evil')).toBe('/admin/login');
  });
});

describe('loginRedirectFor', () => {
  it('sends signed-out visitors to the tenant login and back afterwards', () => {
    expect(loginRedirectFor('/admin/msdesign')).toBe('/admin/msdesign/login?next=%2Fadmin%2Fmsdesign');
    expect(loginRedirectFor('/admin/msdesign/calendar')).toBe('/admin/msdesign/login?next=%2Fadmin%2Fmsdesign%2Fcalendar');
  });

  it('leaves login pages, the admin index and public pages alone', () => {
    expect(loginRedirectFor('/admin/msdesign/login')).toBeNull();
    expect(loginRedirectFor('/admin/login')).toBeNull();
    expect(loginRedirectFor('/admin')).toBeNull();
    expect(loginRedirectFor('/msdesign')).toBeNull();
  });
});
