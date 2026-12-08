import { describe, expect, it } from 'vitest';
import { dayOptions, slotDays, slotsForDay, type DayModeData, type SlotModeData } from './flow';

const dayData: DayModeData = {
  today: '2026-12-14',
  lastDay: '2026-12-19',
  capacityPerDay: 2,
  openWeekdays: [1, 2, 3, 4, 5],
  fewThreshold: 1,
  closures: ['2026-12-16'],
  usage: [
    { day: '2026-12-15', used: 2 },
    { day: '2026-12-17', used: 1 },
  ],
};

describe('dayOptions', () => {
  it('turns usage counts into statuses and hides closed days', () => {
    const days = dayOptions(dayData, 1);
    expect(days.map((d) => [d.date, d.status, d.canStart])).toEqual([
      ['2026-12-14', 'free', true],
      ['2026-12-15', 'full', false],
      ['2026-12-17', 'few', true],
      ['2026-12-18', 'free', true],
    ]);
  });

  it('blocks a start day when a later day of the job is full', () => {
    const monday = dayOptions(dayData, 2).find((d) => d.date === '2026-12-14');
    expect(monday?.canStart).toBe(false);
  });
});

const slotData: SlotModeData = {
  today: '2026-12-14',
  nowMinutes: 9 * 60 + 10,
  lastDay: '2026-12-20',
  stepMinutes: 30,
  bufferMinutes: 0,
  minNoticeMinutes: 60,
  staffIds: ['a', 'b'],
  hours: [
    { staffId: 'a', weekday: 1, opens: '09:00:00', closes: '12:00:00' },
    { staffId: 'a', weekday: 2, opens: '09:00:00', closes: '12:00:00' },
    { staffId: null, weekday: 1, opens: '10:00', closes: '12:00' },
  ],
  closures: [{ staffId: 'a', from: '2026-12-15', to: '2026-12-15' }],
  busy: [{ staffId: 'a', date: '2026-12-14', start: 11 * 60, end: 11 * 60 + 30 }],
};

describe('slotsForDay', () => {
  it('respects notice, busy blocks and falls back to shop hours for staff without their own', () => {
    const slots = slotsForDay(slotData, '2026-12-14', 30, 'any');
    expect(slots.map((s) => [s.label, s.staffIds])).toEqual([
      ['10:30', ['a', 'b']],
      ['11:00', ['b']],
      ['11:30', ['a', 'b']],
    ]);
  });

  it('returns nothing on a staff closure or outside the booking window', () => {
    expect(slotsForDay(slotData, '2026-12-15', 30, 'a')).toEqual([]);
    expect(slotsForDay(slotData, '2026-12-21', 30, 'any')).toEqual([]);
  });
});

describe('slotDays', () => {
  it('lists days on which the chosen staff works', () => {
    expect(slotDays(slotData, 'a')).toEqual(['2026-12-14']);
    expect(slotDays(slotData, 'any')).toEqual(['2026-12-14']);
    expect(slotDays({ ...slotData, closures: [] }, 'a')).toEqual(['2026-12-14', '2026-12-15']);
    expect(slotDays({ ...slotData, closures: [] }, 'b')).toEqual(['2026-12-14']);
  });
});
