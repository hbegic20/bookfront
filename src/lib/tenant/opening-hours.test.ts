import { describe, expect, it } from 'vitest';
import { openingHoursGroups, type WorkingHoursRow } from './opening-hours';

const row = (weekday: number, opens: string, closes: string, staff_id: string | null = null): WorkingHoursRow => ({
  weekday,
  opens,
  closes,
  staff_id,
});

describe('openingHoursGroups', () => {
  it('groups days with the same hours, Monday first, and marks missing days closed', () => {
    const rows = [1, 2, 3, 4, 5].map((d) => row(d, '08:00:00', '17:00:00')).concat(row(6, '08:00:00', '13:00:00'));
    expect(openingHoursGroups(rows)).toEqual([
      { from: 1, to: 5, ranges: [{ opens: '08:00', closes: '17:00' }] },
      { from: 6, to: 6, ranges: [{ opens: '08:00', closes: '13:00' }] },
      { from: 0, to: 0, ranges: [] },
    ]);
  });

  it('merges staff hours when the shop has no own hours, keeping a shared break', () => {
    const rows = ['a', 'b'].flatMap((s) => [row(1, '09:00', '13:00', s), row(1, '14:00', '20:00', s)]);
    expect(openingHoursGroups(rows)[0]).toEqual({
      from: 1,
      to: 1,
      ranges: [
        { opens: '09:00', closes: '13:00' },
        { opens: '14:00', closes: '20:00' },
      ],
    });
  });

  it('prefers shop-level hours over staff hours', () => {
    const rows = [row(1, '10:00', '18:00'), row(1, '09:00', '20:00', 'a')];
    expect(openingHoursGroups(rows)[0]?.ranges).toEqual([{ opens: '10:00', closes: '18:00' }]);
  });

  it('shows a fully closed week as one closed group', () => {
    expect(openingHoursGroups([])).toEqual([{ from: 1, to: 0, ranges: [] }]);
  });
});
