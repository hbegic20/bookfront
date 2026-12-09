import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { SharePanel } from '@/components/admin/share-panel';
import { StatusBadge } from '@/components/admin/status-badge';
import { inputClass } from '@/components/booking/field';
import { jobDays, statusOptions } from '@/lib/admin/calendar';
import { suggestedPrice } from '@/lib/admin/price';
import { statusLabel, type BookingStatus } from '@/lib/admin/dashboard';
import { dateRange, zonedParts } from '@/lib/booking';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { priceLabel, telHref } from '@/lib/tenant/display';
import { getTenant } from '@/lib/tenant/get-tenant';
import { tenantPublicUrl } from '@/lib/tenant/public-url';
import { decideRequest, saveBookingPrice, saveInternalNote, updateBookingStatus } from '../actions';
import { dateTools } from '../../date-tools';

export const instant = false;

type Joined<T> = T | T[] | null;
const one = <T,>(v: Joined<T>): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function BookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string; id: string }>;
  searchParams: Promise<{ error?: string; saved?: string; notify?: string; priceSaved?: string }>;
}) {
  const [{ tenant: slug, id }, { error: errorCode, saved, notify, priceSaved }] = await Promise.all([params, searchParams]);
  if (!UUID.test(id)) notFound();
  const tenant = await getTenant(slug);
  if (!tenant) notFound();

  const { config } = tenant;
  const locale = config.defaultLocale;
  const supabase = await createSupabaseServerClient();
  const { data: b } = await supabase
    .from('bookings')
    .select(
      'id, start_date, days, starts_at, ends_at, status, price, customer_note, internal_note, created_at, services(name, price_from, price_to), staff(name), customers(name, phone, email)',
    )
    .eq('id', id)
    .eq('tenant_id', tenant.id)
    .maybeSingle();
  if (!b) notFound();

  const [t, tStatus, tErrors, dates] = await Promise.all([
    getTranslations({ locale, namespace: 'admin.booking' }),
    getTranslations({ locale, namespace: 'admin.status' }),
    getTranslations({ locale, namespace: 'errors' }),
    dateTools(tenant),
  ]);
  const customer = one(b.customers as Joined<{ name: string; phone: string; email: string | null }>);
  const status = b.status as BookingStatus;
  const today = zonedParts(new Date(), config.timezone).date;
  const label = statusLabel(status, b.start_date, today);
  const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

  let when: string;
  let calendarDate: string;
  let shareWhen: string;
  if (b.start_date && config.booking.mode === 'day_capacity') {
    const { data: closures } = await supabase
      .from('closures')
      .select('date_from, date_to')
      .eq('tenant_id', tenant.id)
      .is('staff_id', null)
      .gte('date_to', b.start_date);
    const span = jobDays(
      { startDate: b.start_date, days: b.days },
      config.booking.openWeekdays,
      (closures ?? []).flatMap((c) => dateRange(c.date_from, c.date_to)),
    );
    const last = span.at(-1);
    when = capitalize(dates.long(b.start_date)) + (last && last !== b.start_date ? ` ${t('until', { date: dates.long(last) })}` : '');
    calendarDate = b.start_date;
    shareWhen = t('dropOff', { date: dates.long(b.start_date), time: config.booking.dropOffTime });
  } else {
    const local = zonedParts(new Date(b.starts_at), config.timezone).date;
    when = `${capitalize(dates.long(local))}, ${dates.time(b.starts_at)}–${dates.time(b.ends_at)}`;
    calendarDate = local;
    shareWhen = `${dates.long(local)}, ${dates.time(b.starts_at)}`;
  }

  const service = one(b.services as Joined<{ name: string; price_from: number | null; price_to: number | null }>);
  const serviceName = service?.name ?? '';
  const price = b.price === null ? null : Number(b.price);
  const formatted = price === null ? null : priceLabel(price, price, config.currency, locale);
  const priceText = formatted?.kind === 'exact' ? formatted.price : '';
  const priceDraft = suggestedPrice(price, service?.price_from ?? null, service?.price_to ?? null, locale);
  const priceField = (id: string) => (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-medium">
        {t('price', { currency: config.currency })}
      </label>
      <input
        id={id}
        name="price"
        inputMode="decimal"
        defaultValue={priceDraft}
        aria-describedby={`${id}-hint`}
        className={`${inputClass} max-w-48`}
      />
      <p id={`${id}-hint`} className="text-sm text-muted">
        {t('priceHint')}
      </p>
    </div>
  );
  const shareKind = notify === 'confirmed' && status === 'confirmed' ? 'confirmed' : notify === 'declined' && status === 'cancelled' ? 'declined' : null;
  const shareText =
    shareKind === 'confirmed'
      ? priceText
        ? t('shareConfirmedPrice', { name: customer?.name ?? '', service: serviceName, when: shareWhen, price: priceText, business: config.name })
        : t('shareConfirmed', { name: customer?.name ?? '', service: serviceName, when: shareWhen, business: config.name })
      : shareKind === 'declined'
        ? t('shareDeclined', {
            name: customer?.name ?? '',
            when: shareWhen,
            link: await tenantPublicUrl(tenant.id, slug, '/book'),
            business: config.name,
          })
        : '';

  const rows: [string, React.ReactNode][] = [
    [t('service'), serviceName],
    [b.start_date ? t('when') : t('whenSlot'), when],
    ...(b.staff ? ([[t('staff'), one(b.staff as Joined<{ name: string }>)?.name ?? '']] as [string, string][]) : []),
    [
      t('phone'),
      customer?.phone ? (
        <a href={telHref(customer.phone)} className="font-semibold text-primary hover:underline">
          {customer.phone}
        </a>
      ) : (
        ''
      ),
    ],
    ...(customer?.email
      ? ([
          [
            t('email'),
            <a key="email" href={`mailto:${customer.email}`} className="text-primary hover:underline">
              {customer.email}
            </a>,
          ],
        ] as [string, React.ReactNode][])
      : []),
    ...(b.customer_note ? ([[t('customerNote'), b.customer_note]] as [string, string][]) : []),
    ...(priceText ? ([[t('priceRow'), priceText]] as [string, string][]) : []),
    [t('created'), dates.stamp(b.created_at)],
  ];

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8 px-4 py-6 md:px-8 md:py-10">
      <div>
        <a
          href={`/admin/${slug}/calendar?date=${calendarDate}`}
          className="inline-flex min-h-11 items-center font-semibold text-primary underline-offset-4 hover:underline"
        >
          ← {t('back')}
        </a>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-[32px] leading-tight font-bold">{customer?.name}</h1>
          <StatusBadge label={label} text={tStatus(label)} />
        </div>
      </div>

      {errorCode ? (
        <p role="alert" className="rounded-brand border border-primary bg-primary-soft px-4 py-3 font-medium">
          {errorCode === 'decided'
            ? t('alreadyDecided')
            : errorCode === 'price'
              ? t('priceInvalid')
              : tErrors(errorCode === 'slot_taken' ? 'slot_taken' : 'generic')}
        </p>
      ) : null}

      {shareKind ? (
        <SharePanel
          title={shareKind === 'confirmed' ? t('notifyConfirmed') : t('notifyDeclined')}
          text={shareText}
          phone={customer?.phone ?? ''}
          labels={{ viber: t('viber'), whatsapp: t('whatsapp'), sms: t('sms'), copy: t('copy'), copied: t('copied') }}
        />
      ) : null}

      {status === 'pending' ? (
        <section className="flex flex-col gap-4 rounded-brand border-2 border-primary bg-primary-soft p-5">
          <div>
            <h2 className="text-lg font-semibold">{t('requestTitle')}</h2>
            <p className="mt-1 text-sm">{t('requestHint')}</p>
          </div>
          <form action={decideRequest} className="flex flex-col gap-4">
            <input type="hidden" name="slug" value={slug} />
            <input type="hidden" name="id" value={b.id} />
            {priceField('request-price')}
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                name="decision"
                value="confirm"
                className="min-h-12 flex-1 rounded-brand bg-primary px-5 text-lg font-semibold text-primary-fg hover:bg-primary/90"
              >
                {t('confirm')}
              </button>
              <button
                type="submit"
                name="decision"
                value="decline"
                className="min-h-12 rounded-brand border border-border bg-bg px-5 font-semibold text-fg hover:border-primary"
              >
                {t('decline')}
              </button>
            </div>
          </form>
        </section>
      ) : null}

      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 rounded-brand bg-surface p-5">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted">{k}</dt>
            <dd className="font-medium break-words whitespace-pre-line">{v}</dd>
          </div>
        ))}
      </dl>

      <section>
        <h2 className="text-lg font-semibold">{t('status')}</h2>
        <p className="mt-1 text-sm text-muted">{t('statusHint')}</p>
        <form action={updateBookingStatus} className="mt-4">
          <input type="hidden" name="slug" value={slug} />
          <input type="hidden" name="id" value={b.id} />
          <div role="group" aria-label={t('status')} className="flex flex-wrap gap-2">
            {statusOptions(config.booking.mode).map((s) => (
              <button
                key={s}
                type="submit"
                name="status"
                value={s}
                aria-pressed={s === status}
                className={`min-h-11 rounded-brand border px-4 font-semibold ${
                  s === status ? 'border-primary bg-primary text-primary-fg' : 'border-border bg-bg text-fg hover:border-primary'
                }`}
              >
                {tStatus(s)}
              </button>
            ))}
          </div>
        </form>
        <p className="mt-3 text-sm text-muted">{t('freesSpot')}</p>
      </section>

      {status !== 'pending' && status !== 'cancelled' && status !== 'no_show' ? (
        <section>
          <form action={saveBookingPrice} className="flex flex-col gap-2">
            <input type="hidden" name="slug" value={slug} />
            <input type="hidden" name="id" value={b.id} />
            {priceField('price')}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                className="min-h-11 rounded-brand border border-primary px-5 font-semibold text-primary hover:bg-primary-soft"
              >
                {t('savePrice')}
              </button>
              {priceSaved ? (
                <span role="status" className="font-medium">
                  {t('priceSaved')}
                </span>
              ) : null}
            </div>
          </form>
        </section>
      ) : null}

      <section>
        <form action={saveInternalNote} className="flex flex-col gap-2">
          <input type="hidden" name="slug" value={slug} />
          <input type="hidden" name="id" value={b.id} />
          <label htmlFor="note" className="text-lg font-semibold">
            {t('internalNote')}
          </label>
          <p id="note-hint" className="text-sm text-muted">
            {t('internalNoteHint')}
          </p>
          <textarea
            id="note"
            name="note"
            rows={4}
            maxLength={2000}
            defaultValue={b.internal_note}
            aria-describedby="note-hint"
            className={inputClass}
          />
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="min-h-11 rounded-brand bg-primary px-5 font-semibold text-primary-fg hover:bg-primary/90"
            >
              {t('save')}
            </button>
            {saved ? (
              <span role="status" className="font-medium">
                {t('saved')}
              </span>
            ) : null}
          </div>
        </form>
      </section>
    </div>
  );
}
