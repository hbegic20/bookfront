import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

type Strategy = 'network-only' | 'cache-first' | 'stale-while-revalidate' | 'network-first' | 'network-only-offline';

const listeners: Record<string, unknown> = {};
const self: Record<string, unknown> = {
  location: new URL('https://app.example.com/'),
  addEventListener: (type: string, fn: unknown) => {
    listeners[type] = fn;
  },
};
runInNewContext(readFileSync(join(process.cwd(), 'public/sw.js'), 'utf8'), { self, URL, Response, Request, caches: {}, fetch });
const { strategyFor } = self.__sw as { strategyFor: (r: unknown) => Strategy };

function req(url: string, opts: { method?: string; mode?: string; headers?: Record<string, string> } = {}) {
  const headers = new Headers(opts.headers);
  return { url: new URL(url, 'https://app.example.com').href, method: opts.method ?? 'GET', mode: opts.mode ?? 'cors', headers };
}

describe('service worker caching rules', () => {
  it('registers the events it needs', () => {
    for (const type of ['install', 'activate', 'fetch', 'push', 'notificationclick', 'message']) {
      expect(typeof listeners[type]).toBe('function');
    }
  });

  it('never caches availability, bookings or anything from Supabase except public files', () => {
    expect(strategyFor(req('https://abc.supabase.co/rest/v1/rpc/get_day_usage', { method: 'POST' }))).toBe('network-only');
    expect(strategyFor(req('https://abc.supabase.co/rest/v1/rpc/get_busy_slots'))).toBe('network-only');
    expect(strategyFor(req('https://abc.supabase.co/auth/v1/user'))).toBe('network-only');
    expect(strategyFor(req('/api/push/subscribe', { method: 'POST' }))).toBe('network-only');
    expect(strategyFor(req('/msdesign/book?_rsc=abc'))).toBe('network-only');
    expect(strategyFor(req('/msdesign/book', { headers: { RSC: '1' } }))).toBe('network-only');
  });

  it('caches build files and images', () => {
    expect(strategyFor(req('/_next/static/chunks/main-abc123.js'))).toBe('cache-first');
    expect(strategyFor(req('/msdesign/icons/192.png'))).toBe('stale-while-revalidate');
    expect(strategyFor(req('https://abc.supabase.co/storage/v1/object/public/gallery/x.webp'))).toBe('stale-while-revalidate');
    expect(strategyFor(req('https://fonts.gstatic.com/s/inter/v1.woff2'))).toBe('stale-while-revalidate');
  });

  it('never caches videos or partial (range) requests', () => {
    expect(strategyFor(req('https://abc.supabase.co/storage/v1/object/public/videos/t/1.mp4'))).toBe('network-only');
    expect(strategyFor(req('https://abc.supabase.co/storage/v1/object/public/videos/t/1.MOV'))).toBe('network-only');
    expect(strategyFor(req('https://abc.supabase.co/storage/v1/object/public/videos/t/1-poster.jpg'))).toBe('stale-while-revalidate');
    expect(strategyFor(req('https://abc.supabase.co/storage/v1/object/public/gallery/x.webp', { headers: { Range: 'bytes=0-' } }))).toBe(
      'network-only',
    );
  });

  it('keeps public pages for offline, but not booking, status or admin pages', () => {
    expect(strategyFor(req('/msdesign', { mode: 'navigate' }))).toBe('network-first');
    expect(strategyFor(req('/', { mode: 'navigate' }))).toBe('network-first');
    expect(strategyFor(req('/msdesign/book', { mode: 'navigate' }))).toBe('network-only-offline');
    expect(strategyFor(req('/book', { mode: 'navigate' }))).toBe('network-only-offline');
    expect(strategyFor(req('/msdesign/status/abc', { mode: 'navigate' }))).toBe('network-only-offline');
    expect(strategyFor(req('/admin/msdesign', { mode: 'navigate' }))).toBe('network-only-offline');
  });
});
