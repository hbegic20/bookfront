import { describe, expect, it } from 'vitest';
import { zonedParts, zonedTimeToUtc } from './zoned';

const TZ = 'Europe/Sarajevo';

describe('zonedParts', () => {
  it('gives the local date and minutes in the tenant timezone', () => {
    expect(zonedParts(new Date('2026-12-08T23:30:00Z'), TZ)).toEqual({ date: '2026-12-09', minutes: 30 });
    expect(zonedParts(new Date('2026-07-01T08:15:00Z'), TZ)).toEqual({ date: '2026-07-01', minutes: 615 });
  });
});

describe('zonedTimeToUtc', () => {
  it('converts winter and summer local times', () => {
    expect(zonedTimeToUtc('2026-12-14', 9 * 60, TZ).toISOString()).toBe('2026-12-14T08:00:00.000Z');
    expect(zonedTimeToUtc('2026-07-01', 9 * 60, TZ).toISOString()).toBe('2026-07-01T07:00:00.000Z');
  });

  it('handles the days the clocks change', () => {
    expect(zonedTimeToUtc('2026-03-29', 9 * 60, TZ).toISOString()).toBe('2026-03-29T07:00:00.000Z');
    expect(zonedTimeToUtc('2026-10-25', 9 * 60, TZ).toISOString()).toBe('2026-10-25T08:00:00.000Z');
  });

  it('round-trips with zonedParts', () => {
    const utc = zonedTimeToUtc('2026-12-14', 14 * 60 + 45, TZ);
    expect(zonedParts(utc, TZ)).toEqual({ date: '2026-12-14', minutes: 14 * 60 + 45 });
  });
});
