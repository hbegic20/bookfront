import { describe, expect, it } from 'vitest';
import { closureDates, toClosureRanges, toHoursRows } from './rows';

describe('closureDates', () => {
  it('expands every closure into its days', () => {
    expect(
      closureDates([
        { date_from: '2026-12-24', date_to: '2026-12-26' },
        { date_from: '2026-12-31', date_to: '2026-12-31' },
      ]),
    ).toEqual(['2026-12-24', '2026-12-25', '2026-12-26', '2026-12-31']);
  });

  it('clamps closures to the given range', () => {
    expect(closureDates([{ date_from: '2026-12-20', date_to: '2027-01-10' }], '2026-12-30', '2027-01-01')).toEqual([
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
    ]);
  });

  it('skips closures outside the range', () => {
    expect(closureDates([{ date_from: '2026-11-01', date_to: '2026-11-02' }], '2026-12-01', '2026-12-31')).toEqual([]);
  });
});

describe('row mapping', () => {
  it('maps working hours and closures to engine input', () => {
    expect(toHoursRows([{ staff_id: null, weekday: 1, opens: '08:00:00', closes: '16:00:00' }])).toEqual([
      { staffId: null, weekday: 1, opens: '08:00:00', closes: '16:00:00' },
    ]);
    expect(toClosureRanges([{ staff_id: 's1', date_from: '2026-12-24', date_to: '2026-12-26' }])).toEqual([
      { staffId: 's1', from: '2026-12-24', to: '2026-12-26' },
    ]);
  });
});
