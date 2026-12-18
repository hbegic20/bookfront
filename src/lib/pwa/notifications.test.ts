import { describe, expect, it } from 'vitest';
import { localParts, newBookingNotification, newQuoteNotification, photoWordBs, shortDate, testNotification } from './notifications';

describe('notification texts', () => {
  it('formats short dates in Bosnian and English', () => {
    expect(shortDate('2026-12-15', 'bs')).toBe('uto 15. 12.');
    expect(shortDate('2026-12-15', 'en')).toBe('Tue 15/12');
  });

  it('converts an instant to the tenant’s local time (winter, UTC+1)', () => {
    expect(localParts(new Date('2026-12-16T09:00:00Z'), 'Europe/Sarajevo')).toEqual({ date: '2026-12-16', time: '10:00' });
  });

  it('handles summer time (UTC+2) and dates that change at midnight', () => {
    expect(localParts(new Date('2026-07-01T22:30:00Z'), 'Europe/Sarajevo')).toEqual({ date: '2026-07-02', time: '00:30' });
  });

  it('describes a day-capacity booking', () => {
    const n = newBookingNotification({
      mode: 'day_capacity',
      slug: 'msdesign',
      customerName: 'Amer H.',
      serviceName: 'Presvlačenje sjedišta',
      startDate: '2026-12-15',
      days: 3,
      timezone: 'Europe/Sarajevo',
      locale: 'bs',
      bookingId: 'b1',
    });
    expect(n).toEqual({
      title: 'Nova rezervacija',
      body: 'Amer H. · Presvlačenje sjedišta · donosi auto uto 15. 12.',
      url: '/admin/msdesign/bookings/b1',
      tag: 'booking-b1',
    });
  });

  it('describes a time-slot booking with the barber', () => {
    const n = newBookingNotification({
      mode: 'time_slots',
      slug: 'ostrica',
      customerName: 'Tarik',
      serviceName: 'Šišanje',
      startsAt: new Date('2026-12-16T09:00:00Z'),
      staffName: 'Frizer 1',
      timezone: 'Europe/Sarajevo',
      locale: 'bs',
      bookingId: 'b2',
    });
    expect(n.body).toBe('Tarik · Šišanje · sri 16. 12. 10:00 · Frizer 1');
  });

  it('describes a quote request', () => {
    const n = newQuoteNotification({
      slug: 'msdesign',
      customerName: 'Lejla M.',
      vehicle: 'Škoda Octavia 2015',
      photoCount: 3,
      locale: 'bs',
      quoteId: 'q1',
    });
    expect(n.title).toBe('Novi upit za ponudu');
    expect(n.body).toBe('Lejla M. · Škoda Octavia 2015 · 3 slike');
  });

  it('uses the right Bosnian plural', () => {
    expect([1, 2, 4, 5, 12, 21, 22].map(photoWordBs)).toEqual(['slika', 'slike', 'slike', 'slika', 'slika', 'slika', 'slike']);
  });

  it('describes the test notification in both languages', () => {
    expect(testNotification({ slug: 'msdesign', locale: 'bs' })).toEqual({
      title: 'Obavještenja rade',
      body: 'Ovako ćete dobiti svaku novu rezervaciju i upit.',
      url: '/admin/msdesign',
      tag: 'test',
    });
    expect(testNotification({ slug: 'ostrica', locale: 'en' }).title).toBe('Notifications work');
  });
});
