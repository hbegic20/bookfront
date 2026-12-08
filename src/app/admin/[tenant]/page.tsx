import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { CapacityChart } from '@/components/admin/capacity-chart';
import { KpiCard, Panel, Row } from '@/components/admin/dashboard-parts';
import { StatusBadge } from '@/components/admin/status-badge';
import { statusLabel } from '@/lib/admin/dashboard';
import { getTenant, type Tenant } from '@/lib/tenant/get-tenant';
import { loadDayDashboard, loadSlotDashboard, type QuoteRow } from './dashboard-data';

export const instant = false;

async function dateTools(tenant: Tenant) {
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

export default async function Dashboard({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant: slug } = await params;
  const tenant = await getTenant(slug);
  if (!tenant) notFound();

  const locale = tenant.config.defaultLocale;
  const [t, tStatus, dates] = await Promise.all([
    getTranslations({ locale, namespace: 'admin.dashboard' }),
    getTranslations({ locale, namespace: 'admin.status' }),
    dateTools(tenant),
  ]);
  const now = new Date();
  const showQuotes = tenant.config.features.quoteRequests;

  const quotePanel = (quotes: QuoteRow[]) =>
    showQuotes ? (
      <Panel title={t('quotes')} empty={t('emptyQuotes')}>
        {quotes.map((q) => (
          <Row
            key={q.id}
            title={`${q.customer}${q.vehicle ? ` · ${q.vehicle}` : ''}`}
            detail={[dates.stamp(q.createdAt), q.photos ? t('photos', { count: q.photos }) : '', q.message].filter(Boolean).join(' · ')}
            phone={q.phone}
            callLabel={t('call', { name: q.customer })}
          />
        ))}
      </Panel>
    ) : null;

  if (tenant.config.booking.mode === 'day_capacity') {
    const d = await loadDayDashboard(tenant, now);
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-6 md:px-8 md:py-10">
        <header>
          <h1 className="text-[32px] leading-tight font-bold">{t('title')}</h1>
          <p className="mt-1 text-muted">{t('today', { date: dates.long(d.today) })}</p>
        </header>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <KpiCard value={d.kpi.arrivingToday} label={t('kpi.arrivingToday')} />
          <KpiCard value={d.kpi.inProgress} label={t('kpi.inProgress')} />
          <KpiCard value={d.kpi.ready} label={t('kpi.ready')} />
          {showQuotes ? <KpiCard value={d.kpi.newQuotes} label={t('kpi.newQuotes')} highlight /> : null}
        </div>
        <CapacityChart
          title={t('capacity')}
          days={d.capacity}
          capacity={d.capacityPerDay}
          today={d.today}
          dayLabel={dates.short}
          valueLabel={(day) =>
            day.state === 'full'
              ? t('dayFull', { used: day.used, capacity: d.capacityPerDay })
              : t('dayValue', { used: day.used, capacity: d.capacityPerDay })
          }
          legend={{ busy: t('legend.busy'), full: t('legend.full'), free: t('legend.free') }}
          closedLabel={t('closed')}
        />
        <div className="grid gap-8 lg:grid-cols-2">
          <Panel title={t('arrivals')} empty={t('emptyArrivals')}>
            {d.arrivals.map((j) => (
              <Row
                key={j.id}
                title={j.customer}
                detail={`${j.service} · ${t('days', { count: j.days })}`}
                badge={<StatusBadge label="arrivingToday" text={tStatus('arrivingToday')} />}
                phone={j.phone}
                callLabel={t('call', { name: j.customer })}
              />
            ))}
          </Panel>
          <Panel title={t('jobs')} empty={t('emptyJobs')}>
            {d.inWork.map((j) => {
              const label = statusLabel(j.status, j.startDate, d.today);
              return (
                <Row
                  key={j.id}
                  title={j.customer}
                  detail={`${j.service} · ${dates.short(j.startDate)} · ${t('days', { count: j.days })}`}
                  badge={<StatusBadge label={label} text={tStatus(label)} />}
                  phone={j.phone}
                  callLabel={t('call', { name: j.customer })}
                />
              );
            })}
          </Panel>
        </div>
        {quotePanel(d.quotes)}
      </div>
    );
  }

  const s = await loadSlotDashboard(tenant, now);
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-6 md:px-8 md:py-10">
      <header>
        <h1 className="text-[32px] leading-tight font-bold">{t('title')}</h1>
        <p className="mt-1 text-muted">{t('today', { date: dates.long(s.today) })}</p>
      </header>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiCard value={s.kpi.appointmentsToday} label={t('kpi.appointmentsToday')} />
        <KpiCard value={s.kpi.appointmentsWeek} label={t('kpi.appointmentsWeek')} />
        {showQuotes ? <KpiCard value={s.kpi.newQuotes} label={t('kpi.newQuotes')} highlight /> : null}
      </div>
      <Panel title={t('schedule')} empty={t('emptySchedule')}>
        {s.appointments.map((a) => (
          <Row
            key={a.id}
            lead={a.time}
            title={a.customer}
            detail={`${a.service} · ${a.staff}`}
            badge={<StatusBadge label={a.status} text={tStatus(a.status)} />}
            phone={a.phone}
            callLabel={t('call', { name: a.customer })}
          />
        ))}
      </Panel>
      {quotePanel(s.quotes)}
    </div>
  );
}
