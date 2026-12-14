import { describe, expect, it } from 'vitest';
import { customerOf, nameOf, toDayJob, toQuoteRow } from './rows';

describe('joined relations', () => {
  it('reads a name from an object, an array or nothing', () => {
    expect(nameOf({ name: 'Zamjena neba' })).toBe('Zamjena neba');
    expect(nameOf([{ name: 'Šišanje' }])).toBe('Šišanje');
    expect(nameOf(null)).toBe('');
  });

  it('falls back to empty customer fields', () => {
    expect(customerOf(null)).toEqual({ name: '', phone: '' });
  });
});

describe('row mapping', () => {
  it('maps a booking row to a day job', () => {
    expect(
      toDayJob({
        id: 'b1',
        start_date: '2026-12-14',
        days: 2,
        status: 'confirmed',
        services: { name: 'Presvlačenje' },
        customers: { name: 'Amra', phone: '061 111 222' },
      }),
    ).toEqual({ id: 'b1', startDate: '2026-12-14', days: 2, status: 'confirmed', service: 'Presvlačenje', customer: 'Amra', phone: '061 111 222' });
  });

  it('maps a quote row and counts photos', () => {
    expect(
      toQuoteRow({ id: 'q1', created_at: 'now', vehicle: 'Golf 7', message: '', photo_paths: ['a', 'b'], customers: [{ name: 'Edin', phone: '062' }] }),
    ).toEqual({ id: 'q1', createdAt: 'now', vehicle: 'Golf 7', message: '', photos: 2, customer: 'Edin', phone: '062' });
  });
});
