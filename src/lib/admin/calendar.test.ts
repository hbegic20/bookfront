import { describe, expect, it } from 'vitest';
import {
  dayAgenda,
  dayParam,
  freeGaps,
  freeSlotCount,
  isBookingStatus,
  jobDays,
  monthGrid,
  monthStart,
  shiftMonth,
  statusOptions,
  timeAxis,
} from './calendar';
import { weekOf } from './dashboard';

describe('dayAgenda', () => {
  const open = [1, 2, 3, 4, 5, 6];

  it('puts a multi-day job on every working day it occupies, skipping Sunday', () => {
    const job = { id: 'a', startDate: '2026-12-12', days: 2 };
    expect(jobDays(job, open)).toEqual(['2026-12-12', '2026-12-14']);
    const agenda = dayAgenda([job], weekOf('2026-12-14'), open);
    expect(agenda.get('2026-12-14')?.map((j) => j.id)).toEqual(['a']);
    expect(agenda.get('2026-12-15')).toEqual([]);
  });

  it('skips shop closures', () => {
    const job = { id: 'b', startDate: '2026-12-08', days: 2 };
    const agenda = dayAgenda([job], weekOf('2026-12-08'), open, ['2026-12-09']);
    expect([...agenda.entries()].filter(([, jobs]) => jobs.length).map(([d]) => d)).toEqual(['2026-12-08', '2026-12-10']);
  });
});

describe('status options', () => {
  it('offers waiting for material only to day-capacity businesses', () => {
    expect(statusOptions('day_capacity')).toContain('waiting_material');
    expect(statusOptions('time_slots')).not.toContain('waiting_material');
    expect(isBookingStatus('ready')).toBe(true);
    expect(isBookingStatus('deleted')).toBe(false);
  });
});

describe('month helpers', () => {
  it('reads ?month=YYYY-MM and falls back to the current month', () => {
    expect(monthStart('2027-02', '2026-12-09')).toBe('2027-02-01');
    expect(monthStart(undefined, '2026-12-09')).toBe('2026-12-01');
    expect(monthStart('2027-13', '2026-12-09')).toBe('2026-12-01');
  });

  it('moves whole months across years', () => {
    expect(shiftMonth('2026-12-01', 1)).toBe('2027-01-01');
    expect(shiftMonth('2026-01-01', -1)).toBe('2025-12-01');
  });

  it('builds Monday-first weeks that cover the whole month', () => {
    const grid = monthGrid('2026-12-01');
    expect(grid[0]![0]).toBe('2026-11-30');
    expect(grid.at(-1)!.at(-1)).toBe('2027-01-03');
    expect(grid).toHaveLength(5);
    expect(grid.flat()).toContain('2026-12-31');
  });

  it('accepts only real dates for ?date=', () => {
    expect(dayParam('2026-12-10', '2026-12-09')).toBe('2026-12-10');
    expect(dayParam('2026-02-30', '2026-12-09')).toBe('2026-12-09');
    expect(dayParam(undefined, '2026-12-09')).toBe('2026-12-09');
  });
});

describe('freeGaps', () => {
  const h = (a: number, b: number) => ({ start: a * 60, end: b * 60 });

  it('returns working hours minus bookings', () => {
    expect(freeGaps([h(9, 17)], [h(10, 11), h(13, 14)])).toEqual([h(9, 10), h(11, 13), h(14, 17)]);
  });

  it('keeps the buffer around bookings busy', () => {
    expect(freeGaps([h(9, 12)], [h(10, 11)], { buffer: 15 })).toEqual([
      { start: 540, end: 585 },
      { start: 675, end: 720 },
    ]);
  });

  it('drops time that has already passed and gaps too short to book', () => {
    expect(freeGaps([h(9, 17)], [h(12, 16)], { notBefore: 11 * 60 + 40, minLength: 30 })).toEqual([h(16, 17)]);
  });

  it('handles breaks and overlapping bookings', () => {
    expect(freeGaps([h(9, 12), h(13, 17)], [h(10, 11), { start: 630, end: 720 }])).toEqual([h(9, 10), h(13, 17)]);
  });
});

describe('timeAxis', () => {
  it('rounds to whole hours around all spans', () => {
    expect(timeAxis([{ start: 545, end: 700 }, { start: 600, end: 1050 }])).toEqual({ start: 540, end: 1080 });
  });
});

describe('freeSlotCount', () => {
  it('counts how many of the shortest appointment fit into the gaps', () => {
    expect(freeSlotCount([{ start: 540, end: 630 }, { start: 700, end: 720 }], 30)).toBe(3);
  });
});
