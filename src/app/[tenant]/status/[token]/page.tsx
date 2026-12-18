import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { Check, Phone } from 'lucide-react';
import { FlowHeader } from '@/components/booking/flow-header';
import { Summary } from '@/components/booking/parts';
import { primaryButton, quietLinkButton } from '@/components/ui/styles';
import type { BookingStatus } from '@/lib/admin/dashboard';
import { statusTimeline } from '@/lib/booking/status-timeline';
import { createSupabaseAnonClient } from '@/lib/supabase/anon';
import { getBasePath } from '@/lib/tenant/base-path';
import { dateTools } from '@/lib/tenant/date-tools';
import { telHref } from '@/lib/tenant/display';
import { getTenant } from '@/lib/tenant/get-tenant';
import { capitalize, UUID_RE } from '@/lib/text';

export const instant = false;

export const metadata: Metadata = { robots: { index: false, follow: false } };

interface BookingStatusRow {
  tenant_slug: string;
  service_name: string;
  status: BookingStatus;
  start_date: string | null;
  days: number | null;
  starts_at: string | null;
  ends_at: string | null;
  drop_off_time: string | null;
}

export default async function StatusPage({ params }: { params: Promise<{ tenant: string; token: string }> }) {
  const { tenant: slug, token } = await params;
  if (!UUID_RE.test(token)) notFound();
  const tenant = await getTenant(slug);
  if (!tenant || !tenant.config.features.statusPage) notFound();

  const { data: booking } = await createSupabaseAnonClient()
    .rpc('get_booking_status', { p_token: token })
    .maybeSingle<BookingStatusRow>();
  if (!booking || booking.tenant_slug !== slug) notFound();

  const { config } = tenant;
  const locale = config.defaultLocale;
  const mode = config.booking.mode;
  const [basePath, messages, t, tBooking, tHome, dates] = await Promise.all([
    getBasePath(slug),
    getMessages({ locale }),
    getTranslations({ locale, namespace: 'status' }),
    getTranslations({ locale, namespace: 'booking' }),
    getTranslations({ locale, namespace: 'home' }),
    dateTools(tenant),
  ]);
  const timeline = statusTimeline(booking.status, mode);
  const current = timeline.steps.find((s) => s.state === 'current')?.key ?? (timeline.cancelled ? null : 'completed');
  const when = capitalize(dates.bookingWhen(booking));
  const rows: [string, string][] = [[tBooking('summary.service'), booking.service_name]];
  if (booking.start_date && booking.days) rows.push([t('duration'), tHome('days', { count: booking.days })]);
  const home = basePath || '/';

  return (
    <NextIntlClientProvider locale={locale} messages={{ booking: messages.booking }}>
      <FlowHeader tenantName={config.name} title={t('title')} back={{ href: home, label: tBooking('backHome') }} />
      <main className="mx-auto flex max-w-xl flex-col gap-6 px-4 py-6">
        <div aria-live="polite" className="rounded-brand border border-primary bg-primary-soft p-5">
          <p className="text-sm font-semibold text-muted">{t('now')}</p>
          <p className="mt-1 text-2xl font-bold">{timeline.cancelled ? t('cancelled.title') : t(`step.${current}.${mode}`)}</p>
          <p className="mt-2">
            {timeline.cancelled
              ? t('cancelled.body')
              : timeline.waitingMaterial
                ? t('waitingMaterial')
                : t(`hint.${current}.${mode}`)}
          </p>
        </div>

        <Summary title={when} rows={rows} />

        {timeline.steps.length > 0 ? (
          <section aria-labelledby="progress-title">
            <h2 id="progress-title" className="mb-3 text-lg font-bold">
              {t('progress')}
            </h2>
            <ol className="flex flex-col">
              {timeline.steps.map((step, i) => {
                const last = i === timeline.steps.length - 1;
                return (
                  <li
                    key={step.key}
                    aria-current={step.state === 'current' ? 'step' : undefined}
                    className="relative flex gap-3 pb-5 last:pb-0"
                  >
                    {last ? null : (
                      <span
                        aria-hidden="true"
                        className={`absolute top-8 bottom-0 left-[15px] w-0.5 ${step.state === 'done' ? 'bg-primary' : 'bg-border'}`}
                      />
                    )}
                    <span
                      aria-hidden="true"
                      className={`relative flex size-8 shrink-0 items-center justify-center rounded-full border-2 ${
                        step.state === 'done'
                          ? 'border-primary bg-primary text-primary-fg'
                          : step.state === 'current'
                            ? 'border-primary bg-bg text-primary'
                            : 'border-border bg-bg text-muted'
                      }`}
                    >
                      {step.state === 'done' ? <Check size={16} strokeWidth={3} /> : <span className="text-sm font-bold">{i + 1}</span>}
                    </span>
                    <span className={`pt-1 ${step.state === 'upcoming' ? 'text-muted' : 'font-semibold'}`}>
                      {t(`step.${step.key}.${mode}`)}
                      <span className="sr-only"> – {t(`state.${step.state}`)}</span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>
        ) : null}

        <div className="flex flex-col gap-3">
          {config.contact.phone ? (
            <a href={telHref(config.contact.phone)} className={`${primaryButton} inline-flex items-center justify-center gap-2`}>
              <Phone aria-hidden="true" size={18} />
              {t('call', { business: config.name })}
            </a>
          ) : null}
          {timeline.cancelled ? (
            <a href={`${basePath}/book`} className={quietLinkButton}>
              {t('cancelled.bookAgain')}
            </a>
          ) : null}
          <a href={home} className={quietLinkButton}>
            {tBooking('backHome')}
          </a>
        </div>
      </main>
    </NextIntlClientProvider>
  );
}
