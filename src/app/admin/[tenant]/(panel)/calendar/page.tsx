import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { DaySchedule, type ScheduleColumn } from '@/components/admin/calendar/day-schedule';
import { MonthGrid } from '@/components/admin/calendar/month-grid';
import { LinkPending } from '@/components/admin/link-pending';
import { Panel, Row } from '@/components/admin/dashboard-parts';
import { StatusBadge } from '@/components/admin/status-badge';
import { pageTitle } from '@/components/ui/styles';
import { dayAgenda, dayParam, freeGaps, freeSlotCount, jobDays, monthGrid, monthStart, shiftMonth, timeAxis } from '@/lib/admin/calendar';
import { statusLabel, weekOf } from '@/lib/admin/dashboard';
import { addDays, weekday, zonedParts } from '@/lib/booking';
import { getTenant } from '@/lib/tenant/get-tenant';
import { capitalize } from '@/lib/text';
import { dateTools } from '@/lib/tenant/date-tools';
import { loadMonth, loadSlotWeek } from './data';
import Link from 'next/link';

export const instant = false;

const navButton =
  'relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-brand border border-border px-4 font-semibold text-fg hover:border-primary';

function Header({ title, subtitle, nav }: { title: string; subtitle: string; nav: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className={pageTitle}>{title}</h1>
        <p className="mt-1 text-muted first-letter:uppercase">{subtitle}</p>
      </div>
      <nav className="flex gap-2">{nav}</nav>
    </header>
  );
}

export default async function CalendarPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{ month?: string; date?: string }>;
}) {
  const [{ tenant: slug }, query] = await Promise.all([params, searchParams]);
  const tenant = await getTenant(slug);
  if (!tenant) notFound();

  const { config } = tenant;
  const locale = config.defaultLocale;
  const [t, tDash, tStatus, tDays, tMonths, dates] = await Promise.all([
    getTranslations({ locale, namespace: 'admin.calendar' }),
    getTranslations({ locale, namespace: 'admin.dashboard' }),
    getTranslations({ locale, namespace: 'admin.status' }),
    getTranslations({ locale, namespace: 'weekdays' }),
    getTranslations({ locale, namespace: 'months' }),
    dateTools(tenant),
  ]);
  const now = zonedParts(new Date(), config.timezone);
  const today = now.date;
  const base = `/admin/${slug}/calendar`;

  if (config.booking.mode === 'day_capacity') {
    const booking = config.booking;
    const first = monthStart(query.month, query.date?.slice(0, 7) ?? today);
    const month = first.slice(0, 7);
    const weeks = monthGrid(first);
    const gridDays = weeks.flat();
    const { jobs, closed, days } = await loadMonth(tenant, gridDays[0]!, gridDays.at(-1)!);
    const byDate = new Map(days.map((d) => [d.date, d]));
    const selected = query.date && byDate.has(query.date) ? query.date : today.startsWith(month) ? today : null;
    const agenda = selected ? (dayAgenda(jobs, [selected], booking.openWeekdays, closed).get(selected) ?? []) : [];
    const monthTitle = t('month', { month: tMonths(String(Number(month.slice(5))) as '1'), year: month.slice(0, 4) });
    const monthHref = (m: string) => `${base}?month=${m.slice(0, 7)}`;

    return (
      <div className="flex max-w-5xl flex-col gap-8 px-4 py-6 md:px-10 md:py-10">
        <Header
          title={t('title')}
          subtitle={monthTitle}
          nav={
            <>
              <Link href={monthHref(shiftMonth(first, -1))} aria-label={t('prevMonth')} className={navButton}>
                <ChevronLeft aria-hidden="true" size={20} />
                <LinkPending />
              </Link>
              <Link href={base} aria-current={today.startsWith(month) ? 'page' : undefined} className={navButton}>
                {t('thisMonth')}
                <LinkPending />
              </Link>
              <Link href={monthHref(shiftMonth(first, 1))} aria-label={t('nextMonth')} className={navButton}>
                <ChevronRight aria-hidden="true" size={20} />
                <LinkPending />
              </Link>
            </>
          }
        />
        <MonthGrid
          weeks={weeks}
          days={byDate}
          month={month}
          today={today}
          selected={selected}
          capacity={booking.capacityPerDay}
          hrefFor={(d) => `${base}?month=${month}&date=${d}`}
          weekdayLabels={weekOf(gridDays[0]!).map((d) => tDays(String(weekday(d)) as '0'))}
          cellLabel={(d) =>
            d.status === 'closed'
              ? t('cellClosed', { date: dates.long(d.date) })
              : d.status === 'full'
                ? t('cellFull', { date: dates.long(d.date) })
                : t('cell', { date: dates.long(d.date), used: d.used, capacity: booking.capacityPerDay })
          }
          stateLabel={(d) => (d.status === 'full' ? t('full') : t('freeCount', { count: d.free }))}
          legend={{ free: t('legend.free'), few: t('legend.few'), full: t('legend.full'), closed: t('legend.closed') }}
        />
        {selected ? (
          <Panel
            title={
              <>
                {capitalize(dates.long(selected))}
                <span className="ml-2 text-[15px] font-medium text-muted">
                  {byDate.get(selected)?.status === 'closed'
                    ? t('closed')
                    : t('dayCount', { used: byDate.get(selected)?.used ?? 0, capacity: booking.capacityPerDay })}
                </span>
              </>
            }
            empty={t('empty')}
          >
            {agenda.map((j) => {
              const span = jobDays(j, booking.openWeekdays, closed);
              const label = statusLabel(j.status, j.startDate, today);
              return (
                <Row
                  key={j.id}
                  href={`/admin/${slug}/bookings/${j.id}`}
                  title={j.customer}
                  detail={[j.service, span.length > 1 ? t('jobDay', { n: span.indexOf(selected) + 1, total: span.length }) : '']
                    .filter(Boolean)
                    .join(' · ')}
                  badge={<StatusBadge label={label} text={tStatus(label)} />}
                  phone={j.phone}
                  callLabel={tDash('call', { name: j.customer })}
                />
              );
            })}
          </Panel>
        ) : null}
      </div>
    );
  }

  const date = dayParam(query.date, today);
  const week = weekOf(date);
  const data = await loadSlotWeek(tenant, week);
  const step = config.booking.stepMinutes;
  const notBeforeOn = (d: string) => (d < today ? 1440 : d === today ? Math.ceil(now.minutes / step) * step : 0);

  const columnsFor = (d: string): ScheduleColumn[] => {
    const staffColumns = data.staff.map((s) => {
      const hours = data.hoursFor(d, s.id);
      const mine = data.bookings.filter((b) => b.date === d && b.staffId === s.id);
      return {
        id: s.id,
        name: s.name,
        hours,
        free: freeGaps(hours, mine, { buffer: data.buffer, notBefore: notBeforeOn(d), minLength: data.minLength }),
        bookings: mine.map((b) => ({
          id: b.id,
          start: b.start,
          end: b.end,
          title: b.customer,
          detail: b.service,
          pending: b.status === 'pending',
          href: `/admin/${slug}/bookings/${b.id}`,
        })),
      };
    });
    const known = new Set(data.staff.map((s) => s.id));
    const orphans = data.bookings.filter((b) => b.date === d && (!b.staffId || !known.has(b.staffId)));
    if (orphans.length === 0) return staffColumns;
    return [
      ...staffColumns,
      {
        id: 'unassigned',
        name: t('unassigned'),
        hours: [],
        free: [],
        bookings: orphans.map((b) => ({
          id: b.id,
          start: b.start,
          end: b.end,
          title: b.customer,
          detail: b.service,
          pending: b.status === 'pending',
          href: `/admin/${slug}/bookings/${b.id}`,
        })),
      },
    ];
  };

  const weekSummary = week.map((d) => {
    const cols = columnsFor(d);
    const open = cols.some((c) => c.hours.length > 0);
    const free = cols.reduce((sum, c) => sum + freeSlotCount(c.free, data.minLength), 0);
    const booked = cols.reduce((sum, c) => sum + c.bookings.length, 0);
    return { date: d, open, free, booked, past: d < today };
  });
  const columns = columnsFor(date);
  const axis = timeAxis(columns.flatMap((c) => [...c.hours, ...c.bookings]));
  const dayHref = (d: string) => `${base}?date=${d}`;

  return (
    <div className="flex max-w-6xl flex-col gap-6 px-4 py-6 md:px-10 md:py-10">
      <Header
        title={t('title')}
        subtitle={dates.long(date)}
        nav={
          <>
            <Link href={dayHref(addDays(date, -1))} aria-label={t('prevDay')} className={navButton}>
              <ChevronLeft aria-hidden="true" size={20} />
              <LinkPending />
            </Link>
            <Link href={base} aria-current={date === today ? 'page' : undefined} className={navButton}>
              {t('today')}
              <LinkPending />
            </Link>
            <Link href={dayHref(addDays(date, 1))} aria-label={t('nextDay')} className={navButton}>
              <ChevronRight aria-hidden="true" size={20} />
              <LinkPending />
            </Link>
          </>
        }
      />

      <ul className="grid auto-cols-[minmax(5.5rem,1fr)] grid-flow-col gap-1 overflow-x-auto pb-1 md:gap-2">
        {weekSummary.map((s) => (
          <li key={s.date}>
            <Link
              href={dayHref(s.date)}
              aria-current={s.date === date ? 'date' : undefined}
              className={`relative flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-brand border px-1 py-2 text-center ${
                s.date === date ? 'border-primary bg-primary text-primary-fg' : 'border-border bg-bg text-fg hover:border-primary'
              }`}
            >
              <span className="text-[13px] font-semibold">{dates.short(s.date)}</span>
              <span className={`text-[12px] leading-tight ${s.date === date ? '' : 'text-muted'}`}>
                {!s.open ? t('closed') : s.past ? t('past') : s.free > 0 ? t('freeSlots', { count: s.free }) : t('noFree')}
              </span>
              {s.booked > 0 ? (
                <span className="text-[12px] leading-tight font-medium">{t('appointments', { count: s.booked })}</span>
              ) : null}
              <LinkPending />
            </Link>
          </li>
        ))}
      </ul>

      {data.staff.length === 0 ? (
        <p className="rounded-brand border border-dashed border-border px-4 py-6 text-center text-muted">{t('noStaff')}</p>
      ) : (
        <DaySchedule
          columns={columns}
          axis={axis}
          now={date === today ? now.minutes : null}
          label={t('schedule', { date: dates.long(date) })}
          freeLabel={(from, to) => t('freeRange', { from, to })}
          nowLabel={t('now')}
          pendingLabel={t('pending')}
        />
      )}
    </div>
  );
}
