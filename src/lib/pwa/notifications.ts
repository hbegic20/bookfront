import { formatMinutes } from '../booking/dates';
import { zonedParts } from '../booking/zoned';

export interface PushPayload {
  title: string;
  body: string;
  url: string;
  tag: string;
}

const DOW_BS = ['ned', 'pon', 'uto', 'sri', 'čet', 'pet', 'sub'];
const DOW_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function shortDate(isoDate: string, locale: 'bs' | 'en'): string {
  const d = new Date(`${isoDate}T12:00:00Z`);
  const dow = (locale === 'bs' ? DOW_BS : DOW_EN)[d.getUTCDay()];
  const day = d.getUTCDate();
  const month = d.getUTCMonth() + 1;
  return locale === 'bs' ? `${dow} ${day}. ${month}.` : `${dow} ${day}/${month}`;
}

export function localParts(instant: Date, timeZone: string): { date: string; time: string } {
  const { date, minutes } = zonedParts(instant, timeZone);
  return { date, time: formatMinutes(minutes) };
}

export type NewBookingInfo =
  | { mode: 'day_capacity'; startDate: string; days: number }
  | { mode: 'time_slots'; startsAt: Date; staffName: string };

export function newBookingNotification(
  input: {
    slug: string;
    customerName: string;
    serviceName: string;
    timezone: string;
    locale: 'bs' | 'en';
    bookingId: string;
  } & NewBookingInfo,
): PushPayload {
  const bs = input.locale === 'bs';
  let when: string;
  if (input.mode === 'day_capacity') {
    const date = shortDate(input.startDate, input.locale);
    when = bs ? `donosi auto ${date}` : `drop-off ${date}`;
  } else {
    const { date, time } = localParts(input.startsAt, input.timezone);
    when = `${shortDate(date, input.locale)} ${time} · ${input.staffName}`;
  }
  return {
    title: bs ? 'Nova rezervacija' : 'New booking',
    body: `${input.customerName} · ${input.serviceName} · ${when}`,
    url: `/admin/${input.slug}/bookings/${input.bookingId}`,
    tag: `booking-${input.bookingId}`,
  };
}

export function photoWordBs(n: number): string {
  const last = n % 10;
  const lastTwo = n % 100;
  return last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14) ? 'slike' : 'slika';
}

export function testNotification(input: { slug: string; locale: 'bs' | 'en' }): PushPayload {
  const bs = input.locale === 'bs';
  return {
    title: bs ? 'Obavještenja rade' : 'Notifications work',
    body: bs ? 'Ovako ćete dobiti svaku novu rezervaciju i upit.' : 'This is how every new booking and quote will reach you.',
    url: `/admin/${input.slug}`,
    tag: 'test',
  };
}

export function newQuoteNotification(input: {
  slug: string;
  customerName: string;
  vehicle: string;
  photoCount: number;
  locale: 'bs' | 'en';
  quoteId: string;
}): PushPayload {
  const bs = input.locale === 'bs';
  const n = input.photoCount;
  const photos = n > 0 ? ` · ${n} ${bs ? photoWordBs(n) : n === 1 ? 'photo' : 'photos'}` : '';
  return {
    title: bs ? 'Novi upit za ponudu' : 'New quote request',
    body: `${input.customerName}${input.vehicle ? ` · ${input.vehicle}` : ''}${photos}`,
    url: `/admin/${input.slug}/quotes/${input.quoteId}`,
    tag: `quote-${input.quoteId}`,
  };
}
