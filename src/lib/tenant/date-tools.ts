import 'server-only';
import { getTranslations } from 'next-intl/server';
import { dropOffLabel } from '@/lib/admin/drop-off';
import { zonedParts } from '@/lib/booking';
import type { Tenant } from '@/lib/tenant/get-tenant';

export async function dateTools(tenant: Tenant) {
  const { defaultLocale: locale, timezone, booking } = tenant.config;
  const [tBooking, tAdmin, tDays, tDaysLong, tMonths] = await Promise.all([
    getTranslations({ locale, namespace: 'booking' }),
    getTranslations({ locale, namespace: 'admin.booking' }),
    getTranslations({ locale, namespace: 'weekdays' }),
    getTranslations({ locale, namespace: 'weekdaysLong' }),
    getTranslations({ locale, namespace: 'months' }),
  ]);
  const at = (d: string) => new Date(`${d}T00:00:00Z`);
  const long = (d: string) =>
    tBooking('dayLong', {
      weekday: tDaysLong(String(at(d).getUTCDay()) as '0'),
      day: at(d).getUTCDate(),
      month: tMonths(String(at(d).getUTCMonth() + 1) as '1'),
    });
  const time = (iso: string) =>
    new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: timezone }).format(new Date(iso));
  const localDate = (iso: string) => zonedParts(new Date(iso), timezone).date;

  return {
    long,
    time,
    localDate,
    short: (d: string) => `${tDays(String(at(d).getUTCDay()) as '0')} ${at(d).getUTCDate()}`,
    stamp: (iso: string) =>
      new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: timezone,
      }).format(new Date(iso)),
    bookingWhen: (b: { start_date: string | null; starts_at: string | null; drop_off_time?: string | null }) =>
      b.start_date && booking.mode === 'day_capacity'
        ? b.drop_off_time
          ? tAdmin('dropOffAt', { date: long(b.start_date), time: dropOffLabel(b.drop_off_time)! })
          : tAdmin('dropOff', { date: long(b.start_date), time: booking.dropOffTime })
        : b.starts_at
          ? `${long(localDate(b.starts_at))}, ${time(b.starts_at)}`
          : '',
  };
}
