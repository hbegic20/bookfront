import { describe, expect, it } from 'vitest';
import { capacityWeek, statusLabel, statusTone, weekOf } from './dashboard';

describe('weekOf', () => {
  it('returns Monday to Sunday around a date', () => {
    expect(weekOf('2026-12-10')).toEqual([
      '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13',
    ]);
    expect(weekOf('2026-12-13')[0]).toBe('2026-12-07');
    expect(weekOf('2026-12-14')[0]).toBe('2026-12-14');
  });
});

describe('capacityWeek', () => {
  it('lists working days with free, busy, full and closed states', () => {
    const days = capacityWeek({
      today: '2026-12-10',
      capacity: 4,
      openWeekdays: [1, 2, 3, 4, 5, 6],
      closures: ['2026-12-12'],
      usage: [
        { day: '2026-12-08', used: 4 },
        { day: '2026-12-09', used: 2 },
      ],
    });
    expect(days.map((d) => [d.date, d.used, d.state])).toEqual([
      ['2026-12-07', 0, 'free'],
      ['2026-12-08', 4, 'full'],
      ['2026-12-09', 2, 'busy'],
      ['2026-12-10', 0, 'free'],
      ['2026-12-11', 0, 'free'],
      ['2026-12-12', 0, 'closed'],
    ]);
  });
});

describe('status labels', () => {
  it('shows pending and confirmed jobs starting today as arriving today', () => {
    expect(statusLabel('confirmed', '2026-12-10', '2026-12-10')).toBe('arrivingToday');
    expect(statusLabel('pending', '2026-12-11', '2026-12-10')).toBe('pending');
    expect(statusLabel('in_progress', '2026-12-10', '2026-12-10')).toBe('in_progress');
  });

  it('maps labels to the design-system tones', () => {
    expect(statusTone('arrivingToday')).toBe('today');
    expect(statusTone('in_progress')).toBe('progress');
    expect(statusTone('ready')).toBe('done');
    expect(statusTone('pending')).toBe('waiting');
  });
});
