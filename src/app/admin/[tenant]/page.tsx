import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { CapacityChart } from '@/components/admin/capacity-chart';
import { KpiCard, Panel, Row } from '@/components/admin/dashboard-parts';
import { QuoteList } from '@/components/admin/quote-list';
import { StatusBadge } from '@/components/admin/status-badge';
import { AdminAppCard } from '@/components/pwa/admin-app-card';
import { pageTitle } from '@/components/ui/styles';
import { statusLabel } from '@/lib/admin/dashboard';
import type { QuoteRow } from '@/lib/admin/rows';
import { iconPath, iconVersion } from '@/lib/pwa/manifest';
import { getTenant } from '@/lib/tenant/get-tenant';
import { dateTools } from '@/lib/tenant/date-tools';
import { loadDayDashboard, loadSlotDashboard } from './dashboard-data';

export const instant = false;

export default async function Dashboard({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant: slug } = await params;
  const tenant = await getTenant(slug);
  if (!tenant) notFound();

  const locale = tenant.config.defaultLocale;
  const [t, tStatus, tApp, tPush, dates] = await Promise.all([
    getTranslations({ locale, namespace: 'admin.dashboard' }),
    getTranslations({ locale, namespace: 'admin.status' }),
    getTranslations({ locale, namespace: 'admin.app' }),
    getTranslations({ locale, namespace: 'pwa.push' }),
    dateTools(tenant),
  ]);
  const now = new Date();
  const showQuotes = tenant.config.features.quoteRequests;

  const appCard = (
    <AdminAppCard
      slug={slug}
      tenantId={tenant.id}
      iconSrc={iconPath(slug, 'admin', 192, false, iconVersion(tenant.config))}
      text={{
        title: tApp('title'),
        body: tApp('body'),
        install: tApp('install'),
        iosStep1: tApp('iosStep1'),
        iosStep2: tApp('iosStep2'),
        iosStep3: tApp('iosStep3'),
        notNow: tApp('notNow'),
        test: tApp('test'),
        testSending: tApp('testSending'),
        testSent: tApp('testSent'),
        testError: {
          notConfigured: tApp('testError.notConfigured'),
          notSubscribed: tApp('testError.notSubscribed'),
          failed: tApp('testError.failed'),
        },
        push: {
          turnOn: tPush('turnOn'),
          turnOff: tPush('turnOff'),
          on: tPush('on'),
          denied: tPush('denied'),
          unsupported: tPush('unsupported'),
          needsInstall: tPush('needsInstall'),
        },
      }}
    />
  );

  const quotePanel = (quotes: QuoteRow[]) =>
    showQuotes ? <QuoteList tenant={tenant} quotes={quotes} title={t('quotes')} empty={t('emptyQuotes')} /> : null;

  if (tenant.config.booking.mode === 'day_capacity') {
    const d = await loadDayDashboard(tenant, now);
    return (
      <div className="flex max-w-5xl flex-col gap-8 px-4 py-6 md:px-10 md:py-10">
        <header>
          <h1 className={pageTitle}>{t('title')}</h1>
          <p className="mt-1 text-muted">{t('today', { date: dates.long(d.today) })}</p>
        </header>
        {appCard}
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
                href={`/admin/${slug}/bookings/${j.id}`}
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
                  href={`/admin/${slug}/bookings/${j.id}`}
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
    <div className="flex max-w-5xl flex-col gap-8 px-4 py-6 md:px-10 md:py-10">
      <header>
        <h1 className={pageTitle}>{t('title')}</h1>
        <p className="mt-1 text-muted">{t('today', { date: dates.long(s.today) })}</p>
      </header>
      {appCard}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiCard value={s.kpi.appointmentsToday} label={t('kpi.appointmentsToday')} />
        <KpiCard value={s.kpi.appointmentsWeek} label={t('kpi.appointmentsWeek')} />
        {showQuotes ? <KpiCard value={s.kpi.newQuotes} label={t('kpi.newQuotes')} highlight /> : null}
      </div>
      <Panel title={t('schedule')} empty={t('emptySchedule')}>
        {s.appointments.map((a) => (
          <Row
            key={a.id}
            href={`/admin/${slug}/bookings/${a.id}`}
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
