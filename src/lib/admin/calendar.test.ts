import { describe, expect, it } from 'vitest';
import { dayAgenda, isBookingStatus, jobDays, shiftWeek, statusOptions, weekStart } from './calendar';
import { weekOf } from './dashboard';

describe('weekStart', () => {
  it('snaps any date to its Monday and falls back to this week', () => {
    expect(weekStart('2026-12-10', '2026-12-01')).toBe('2026-12-07');
    expect(weekStart(undefined, '2026-12-10')).toBe('2026-12-07');
    expect(weekStart('nonsense', '2026-12-10')).toBe('2026-12-07');
    expect(weekStart('2026-13-45', '2026-12-10')).toBe('2026-12-07');
  });

  it('moves whole weeks', () => {
    expect(shiftWeek('2026-12-07', 1)).toBe('2026-12-14');
    expect(shiftWeek('2026-12-07', -1)).toBe('2026-11-30');
  });
});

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
