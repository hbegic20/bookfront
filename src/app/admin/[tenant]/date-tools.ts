import 'server-only';
import { getTranslations } from 'next-intl/server';
import type { Tenant } from '@/lib/tenant/get-tenant';

export async function dateTools(tenant: Tenant) {
  const locale = tenant.config.defaultLocale;
  const [tBooking, tDays, tDaysLong, tMonths] = await Promise.all([
    getTranslations({ locale, namespace: 'booking' }),
    getTranslations({ locale, namespace: 'weekdays' }),
    getTranslations({ locale, namespace: 'weekdaysLong' }),
    getTranslations({ locale, namespace: 'months' }),
  ]);
  const at = (d: string) => new Date(`${d}T00:00:00Z`);
  return {
    long: (d: string) =>
      tBooking('dayLong', {
        weekday: tDaysLong(String(at(d).getUTCDay()) as '0'),
        day: at(d).getUTCDate(),
        month: tMonths(String(at(d).getUTCMonth() + 1) as '1'),
      }),
    dayMonth: (d: string) =>
      tBooking('dayMonth', { day: at(d).getUTCDate(), month: tMonths(String(at(d).getUTCMonth() + 1) as '1') }),
    time: (iso: string) =>
      new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: tenant.config.timezone }).format(
        new Date(iso),
      ),
    short: (d: string) => `${tDays(String(at(d).getUTCDay()) as '0')} ${at(d).getUTCDate()}`,
    stamp: (iso: string) =>
      new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: tenant.config.timezone,
      }).format(new Date(iso)),
  };
}
