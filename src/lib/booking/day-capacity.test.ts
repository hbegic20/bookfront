import { describe, expect, it } from 'vitest';
import { getDayAvailability, makeIsOpen, occupiedDays } from './day-capacity';

// December 2026: Mon 7 … Fri 11, Sat 12, Sun 13, Mon 14
const MON_TO_FRI = [1, 2, 3, 4, 5];
const MON_TO_SAT = [1, 2, 3, 4, 5, 6];

describe('occupiedDays', () => {
  const isOpen = makeIsOpen(MON_TO_FRI);

  it('skips the weekend for a job dropped off on Friday', () => {
    expect(occupiedDays('2026-12-11', 2, isOpen)).toEqual(['2026-12-11', '2026-12-14']);
  });

  it('returns nothing when the start day is closed', () => {
    expect(occupiedDays('2026-12-12', 1, isOpen)).toEqual([]);
  });

  it('skips holidays', () => {
    const withHoliday = makeIsOpen(MON_TO_FRI, ['2026-12-08']);
    expect(occupiedDays('2026-12-07', 3, withHoliday)).toEqual([
      '2026-12-07',
      '2026-12-09',
      '2026-12-10',
    ]);
  });
});

describe('getDayAvailability', () => {
  const base = {
    from: '2026-12-07',
    to: '2026-12-13',
    capacityPerDay: 2,
    openWeekdays: MON_TO_SAT,
    bookings: [],
    jobDays: 1,
  };

  it('marks closed days and everything else free when empty', () => {
    const days = getDayAvailability(base);
    expect(days).toHaveLength(7);
    expect(days.find((d) => d.date === '2026-12-13')?.status).toBe('closed');
    expect(days.filter((d) => d.status === 'free')).toHaveLength(6); // Mon–Sat, 2 of 2 spots free
  });

  it('uses the "few" threshold', () => {
    const days = getDayAvailability({ ...base, capacityPerDay: 4 });
    expect(days[0]).toMatchObject({ status: 'free', free: 4, canStart: true });
    const tight = getDayAvailability({
      ...base,
      capacityPerDay: 4,
      bookings: [{ startDate: '2026-12-07', days: 1 }, { startDate: '2026-12-07', days: 1 }, { startDate: '2026-12-07', days: 1 }],
    });
    expect(tight[0]).toMatchObject({ status: 'few', used: 3, free: 1, canStart: true });
  });

  it('counts a multi-day booking on every day it occupies', () => {
    const days = getDayAvailability({
      ...base,
      bookings: [{ startDate: '2026-12-08', days: 3 }],
    });
    const used = Object.fromEntries(days.map((d) => [d.date, d.used]));
    expect(used['2026-12-07']).toBe(0);
    expect(used['2026-12-08']).toBe(1);
    expect(used['2026-12-09']).toBe(1);
    expect(used['2026-12-10']).toBe(1);
    expect(used['2026-12-11']).toBe(0);
  });

  it('marks a day full when capacity is reached', () => {
    const days = getDayAvailability({
      ...base,
      bookings: [
        { startDate: '2026-12-09', days: 1 },
        { startDate: '2026-12-09', days: 1 },
      ],
    });
    expect(days.find((d) => d.date === '2026-12-09')).toMatchObject({ status: 'full', free: 0, canStart: false });
  });

  it('cannot start a 3-day job if any of its days is full', () => {
    const days = getDayAvailability({
      ...base,
      jobDays: 3,
      bookings: [
        { startDate: '2026-12-10', days: 1 },
        { startDate: '2026-12-10', days: 1 },
      ],
    });
    const can = Object.fromEntries(days.map((d) => [d.date, d.canStart]));
    expect(can['2026-12-07']).toBe(true); // 7, 8, 9
    expect(can['2026-12-08']).toBe(false); // 8, 9, 10 → 10 is full
    expect(can['2026-12-09']).toBe(false);
    expect(can['2026-12-10']).toBe(false);
    expect(can['2026-12-11']).toBe(true); // 11, 12, (13 closed) 14
  });

  it('looks beyond the visible range when checking a long job', () => {
    const days = getDayAvailability({
      ...base,
      to: '2026-12-12',
      jobDays: 2,
      bookings: [
        { startDate: '2026-12-14', days: 1 },
        { startDate: '2026-12-14', days: 1 },
      ],
    });
    // Saturday 12 + next open day Monday 14 (full) → cannot start on Saturday
    expect(days.find((d) => d.date === '2026-12-12')?.canStart).toBe(false);
  });

  it('rejects invalid input', () => {
    expect(() => getDayAvailability({ ...base, capacityPerDay: 0 })).toThrow();
    expect(() => getDayAvailability({ ...base, jobDays: 0 })).toThrow();
  });
});
