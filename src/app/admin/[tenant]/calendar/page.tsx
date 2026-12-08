import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Panel, Row } from '@/components/admin/dashboard-parts';
import { StatusBadge } from '@/components/admin/status-badge';
import { dayAgenda, jobDays, shiftWeek, weekStart } from '@/lib/admin/calendar';
import { statusLabel, weekOf, type BookingStatus } from '@/lib/admin/dashboard';
import { addDays, dateRange, weekday, zonedParts, zonedTimeToUtc } from '@/lib/booking';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getTenant } from '@/lib/tenant/get-tenant';
import { dateTools } from '../date-tools';

export const instant = false;

type Joined<T> = T | T[] | null;
const one = <T,>(v: Joined<T>): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

const navButton =
  'inline-flex min-h-11 items-center justify-center rounded-brand border border-border px-4 font-semibold text-fg hover:border-primary';

export default async function CalendarPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{ week?: string }>;
}) {
  const [{ tenant: slug }, { week: weekParam }] = await Promise.all([params, searchParams]);
  const tenant = await getTenant(slug);
  if (!tenant) notFound();

  const { config } = tenant;
  const locale = config.defaultLocale;
  const tz = config.timezone;
  const [t, tDash, tStatus, dates] = await Promise.all([
    getTranslations({ locale, namespace: 'admin.calendar' }),
    getTranslations({ locale, namespace: 'admin.dashboard' }),
    getTranslations({ locale, namespace: 'admin.status' }),
    dateTools(tenant),
  ]);
  const today = zonedParts(new Date(), tz).date;
  const monday = weekStart(weekParam, today);
  const week = weekOf(monday);
  const supabase = await createSupabaseServerClient();
  const base = `/admin/${slug}/calendar`;

  const header = (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[32px] leading-tight font-bold">{t('title')}</h1>
        <p className="mt-1 text-muted">{t('week', { from: dates.dayMonth(week[0]!), to: dates.dayMonth(week[6]!) })}</p>
      </div>
      <nav className="flex gap-2">
        <a href={`${base}?week=${shiftWeek(monday, -1)}`} aria-label={t('prev')} className={navButton}>
          ←
        </a>
        <a href={base} aria-current={monday === weekOf(today)[0] ? 'page' : undefined} className={navButton}>
          {t('thisWeek')}
        </a>
        <a href={`${base}?week=${shiftWeek(monday, 1)}`} aria-label={t('next')} className={navButton}>
          →
        </a>
      </nav>
    </header>
  );

  const dayTitle = (d: string, extra: string) => (
    <span className={d === today ? 'text-primary' : ''}>
      {dates.long(d).charAt(0).toUpperCase() + dates.long(d).slice(1)}
      {extra ? <span className="ml-2 text-[15px] font-medium text-muted">{extra}</span> : null}
    </span>
  );

  if (config.booking.mode === 'day_capacity') {
    const booking = config.booking;
    const [rows, closures] = await Promise.all([
      supabase
        .from('bookings')
        .select('id, start_date, days, status, services(name), customers(name, phone)')
        .eq('tenant_id', tenant.id)
        .not('start_date', 'is', null)
        .not('status', 'in', '(cancelled,no_show)')
        .gte('start_date', addDays(monday, -60))
        .lte('start_date', week[6]!)
        .order('start_date'),
      supabase
        .from('closures')
        .select('date_from, date_to')
        .eq('tenant_id', tenant.id)
        .is('staff_id', null)
        .lte('date_from', week[6]!)
        .gte('date_to', addDays(monday, -60)),
    ]);
    if (rows.error) throw rows.error;
    if (closures.error) throw closures.error;

    const closed = (closures.data ?? []).flatMap((c) => dateRange(c.date_from, c.date_to));
    const jobs = (rows.data ?? []).map((b) => {
      const c = one(b.customers as Joined<{ name: string; phone: string }>);
      return {
        id: b.id as string,
        startDate: b.start_date as string,
        days: b.days as number,
        status: b.status as BookingStatus,
        service: one(b.services as Joined<{ name: string }>)?.name ?? '',
        customer: c?.name ?? '',
        phone: c?.phone ?? '',
      };
    });
    const agenda = dayAgenda(jobs, week, booking.openWeekdays, closed);
    const isClosed = (d: string) => !booking.openWeekdays.includes(weekday(d)) || closed.includes(d);

    return (
      <div className="mx-auto flex max-w-4xl flex-col gap-8 px-4 py-6 md:px-8 md:py-10">
        {header}
        {week
          .filter((d) => booking.openWeekdays.includes(weekday(d)) || (agenda.get(d)?.length ?? 0) > 0)
          .map((d) => {
            const list = agenda.get(d) ?? [];
            const used = list.length;
            const count = isClosed(d)
              ? t('closed')
              : used >= booking.capacityPerDay
                ? t('dayCountFull', { used, capacity: booking.capacityPerDay })
                : t('dayCount', { used, capacity: booking.capacityPerDay });
            return (
              <Panel key={d} title={dayTitle(d, count)} empty={t('empty')}>
                {list.map((j) => {
                  const span = jobDays(j, booking.openWeekdays, closed);
                  const label = statusLabel(j.status, j.startDate, today);
                  return (
                    <Row
                      key={j.id}
                      href={`/admin/${slug}/bookings/${j.id}`}
                      title={j.customer}
                      detail={[j.service, span.length > 1 ? t('jobDay', { n: span.indexOf(d) + 1, total: span.length }) : '']
                        .filter(Boolean)
                        .join(' · ')}
                      badge={<StatusBadge label={label} text={tStatus(label)} />}
                      phone={j.phone}
                      callLabel={tDash('call', { name: j.customer })}
                    />
                  );
                })}
              </Panel>
            );
          })}
      </div>
    );
  }

  const { data, error } = await supabase
    .from('bookings')
    .select('id, starts_at, status, staff(name), services(name), customers(name, phone)')
    .eq('tenant_id', tenant.id)
    .gte('starts_at', zonedTimeToUtc(week[0]!, 0, tz).toISOString())
    .lt('starts_at', zonedTimeToUtc(addDays(week[6]!, 1), 0, tz).toISOString())
    .not('status', 'in', '(cancelled,no_show)')
    .order('starts_at');
  if (error) throw error;
  const byDay = new Map(week.map((d) => [d, [] as NonNullable<typeof data>]));
  for (const b of data ?? []) byDay.get(zonedParts(new Date(b.starts_at), tz).date)?.push(b);

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-8 px-4 py-6 md:px-8 md:py-10">
      {header}
      {week.map((d) => {
        const list = byDay.get(d) ?? [];
        return (
          <Panel key={d} title={dayTitle(d, list.length ? t('appointments', { count: list.length }) : '')} empty={t('empty')}>
            {list.map((b) => {
              const c = one(b.customers as Joined<{ name: string; phone: string }>);
              return (
                <Row
                  key={b.id}
                  href={`/admin/${slug}/bookings/${b.id}`}
                  lead={dates.time(b.starts_at)}
                  title={c?.name ?? ''}
                  detail={`${one(b.services as Joined<{ name: string }>)?.name ?? ''} · ${one(b.staff as Joined<{ name: string }>)?.name ?? ''}`}
                  badge={<StatusBadge label={b.status as BookingStatus} text={tStatus(b.status)} />}
                  phone={c?.phone ?? ''}
                  callLabel={tDash('call', { name: c?.name ?? '' })}
                />
              );
            })}
          </Panel>
        );
      })}
    </div>
  );
}
