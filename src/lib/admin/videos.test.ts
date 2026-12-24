import { describe, expect, it } from 'vitest';
import { barber, carUpholstery } from '../tenant/presets';
import {
  applyVideosVisibility,
  checkVideoFile,
  isLowResolution,
  isPortrait,
  isVideoKey,
  moveKey,
  newVideoSchema,
  posterPath,
  videoExt,
  videoPath,
  withVideosSection,
} from './videos';

const TENANT = '11111111-1111-4111-8111-111111111111';
const raw = (config: typeof barber.config) => ({
  ...config,
  name: 'Test',
  contact: { phone: '', email: '', address: '', city: '', hoursText: '', viber: false, whatsapp: false, mapUrl: '' },
  social: { facebook: '', instagram: '' },
});

describe('video files', () => {
  it('accepts mp4, webm and mov up to 50 MB', () => {
    expect(checkVideoFile({ type: 'video/mp4', size: 20_000_000 })).toBe('ok');
    expect(checkVideoFile({ type: 'video/quicktime', size: 1000 })).toBe('ok');
    expect(checkVideoFile({ type: 'video/x-msvideo', size: 1000 })).toBe('type');
    expect(checkVideoFile({ type: 'image/jpeg', size: 1000 })).toBe('type');
    expect(checkVideoFile({ type: 'video/webm', size: 51 * 1024 * 1024 })).toBe('size');
  });

  it('maps types to extensions and builds paths inside the tenant folder', () => {
    expect(videoExt('video/quicktime')).toBe('mov');
    expect(videoExt('video/ogg')).toBeNull();
    expect(videoPath(TENANT, '1734000000000', 'mp4')).toBe(`${TENANT}/1734000000000.mp4`);
    expect(posterPath(TENANT, '1734000000000')).toBe(`${TENANT}/1734000000000-poster.jpg`);
    expect(isVideoKey('1734000000000')).toBe(true);
    expect(isVideoKey('../other')).toBe(false);
  });

  it('validates new video details', () => {
    const ok = { key: '1734', ext: 'mp4', caption: '  Golf 7  ', width: 1080, height: 1920 };
    expect(newVideoSchema.parse(ok).caption).toBe('Golf 7');
    expect(newVideoSchema.safeParse({ ...ok, ext: 'avi' }).success).toBe(false);
    expect(newVideoSchema.safeParse({ ...ok, key: 'a/b' }).success).toBe(false);
    expect(newVideoSchema.safeParse({ ...ok, width: 0 }).success).toBe(false);
  });
});

describe('order and shape', () => {
  it('moves a key one step and stays put at the edges', () => {
    expect(moveKey(['a', 'b', 'c'], 'b', -1)).toEqual(['b', 'a', 'c']);
    expect(moveKey(['a', 'b', 'c'], 'b', 1)).toEqual(['a', 'c', 'b']);
    expect(moveKey(['a', 'b', 'c'], 'a', -1)).toEqual(['a', 'b', 'c']);
    expect(moveKey(['a', 'b', 'c'], 'x', 1)).toEqual(['a', 'b', 'c']);
  });

  it('treats a set as portrait when at least half the videos are', () => {
    expect(isPortrait([{ width: 1080, height: 1920 }])).toBe(true);
    expect(isPortrait([{ width: 1920, height: 1080 }])).toBe(false);
    expect(isPortrait([{ width: 1080, height: 1920 }, { width: 1920, height: 1080 }])).toBe(true);
  });
});

describe('videos visibility', () => {
  it('places the section after the gallery, else after services or the team', () => {
    expect(withVideosSection(['hero', 'services', 'gallery', 'cta'])).toEqual(['hero', 'services', 'gallery', 'videos', 'cta']);
    expect(withVideosSection(['hero', 'priceList', 'team', 'contact'])).toEqual(['hero', 'priceList', 'team', 'videos', 'contact']);
    expect(withVideosSection(['hero', 'cta', 'contact'])).toEqual(['hero', 'videos', 'cta', 'contact']);
    expect(withVideosSection(['hero'])).toEqual(['hero', 'videos']);
    expect(withVideosSection(['hero', 'videos'])).toEqual(['hero', 'videos']);
  });

  it('adds and removes the section in a valid config', () => {
    const on = applyVideosVisibility(raw(carUpholstery.config), true);
    expect(on.ok && (on.config.sections as string[]).includes('videos')).toBe(true);
    const off = applyVideosVisibility(on.ok ? on.config : {}, false);
    expect(off.ok && (off.config.sections as string[]).includes('videos')).toBe(false);
  });

  it('refuses an invalid config', () => {
    expect(applyVideosVisibility({ nonsense: true }, true)).toEqual({ ok: false });
  });
});

describe('video quality', () => {
  it('flags videos under 720 px on the short side', () => {
    expect(isLowResolution({ width: 320, height: 568 })).toBe(true);
    expect(isLowResolution({ width: 720, height: 1280 })).toBe(false);
  });
});
