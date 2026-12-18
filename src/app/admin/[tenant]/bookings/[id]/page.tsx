import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { CopyButton } from '@/components/admin/copy-button';
import { DetailList } from '@/components/admin/detail-list';
import { SharePanel } from '@/components/admin/share-panel';
import { StatusBadge } from '@/components/admin/status-badge';
import { TargetFields } from '@/components/admin/target-fields';
import { inputClass } from '@/components/booking/field';
import { Alert } from '@/components/ui/alert';
import { bigButton, pageTitle, primaryButton } from '@/components/ui/styles';
import { jobDays, statusOptions } from '@/lib/admin/calendar';
import { statusLabel, type BookingStatus } from '@/lib/admin/dashboard';
import { dropOffLabel } from '@/lib/admin/drop-off';
import { suggestedPrice } from '@/lib/admin/price';
import { nameOf } from '@/lib/admin/rows';
import { closureDates, zonedParts } from '@/lib/booking';
import { one, type Joined } from '@/lib/supabase/joined';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { formatPrice, telHref } from '@/lib/tenant/display';
import { getTenant } from '@/lib/tenant/get-tenant';
import { tenantPublicUrl } from '@/lib/tenant/public-url';
import { capitalize, UUID_RE } from '@/lib/text';
import { decideRequest, saveBookingPrice, saveDropOffTime, saveInternalNote, updateBookingStatus } from '../actions';
import { dateTools } from '@/lib/tenant/date-tools';

export const instant = false;


export default async function BookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string; id: string }>;
  searchParams: Promise<{ error?: string; saved?: string; notify?: string; priceSaved?: string; timeSaved?: string }>;
}) {
  const [{ tenant: slug, id }, { error: errorCode, saved, notify, priceSaved, timeSaved }] = await Promise.all([params, searchParams]);
  if (!UUID_RE.test(id)) notFound();
  const tenant = await getTenant(slug);
  if (!tenant) notFound();

  const { config } = tenant;
  const locale = config.defaultLocale;
  const supabase = await createSupabaseServerClient();
  const { data: b } = await supabase
    .from('bookings')
    .select(
      'id, public_token, start_date, days, starts_at, ends_at, drop_off_time, status, price, customer_note, internal_note, created_at, services(name, price_from, price_to), staff(name), customers(name, phone, email)',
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

  let when: string;
  let calendarDate: string;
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
      closureDates(closures ?? []),
    );
    const last = span.at(-1);
    when = capitalize(dates.long(b.start_date)) + (last && last !== b.start_date ? ` ${t('until', { date: dates.long(last) })}` : '');
    calendarDate = b.start_date;
  } else {
    const local = dates.localDate(b.starts_at);
    when = `${capitalize(dates.long(local))}, ${dates.time(b.starts_at)}–${dates.time(b.ends_at)}`;
    calendarDate = local;
  }
  const shareWhen = dates.bookingWhen(b);

  const service = one(b.services as Joined<{ name: string; price_from: number | null; price_to: number | null }>);
  const serviceName = service?.name ?? '';
  const price = b.price === null ? null : Number(b.price);
  const priceText = price === null ? '' : formatPrice(price, config.currency, locale);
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
  const dayBooking = Boolean(b.start_date) && config.booking.mode === 'day_capacity';
  const defaultDropOff = config.booking.mode === 'day_capacity' ? config.booking.dropOffTime : '';
  const dropOff = dropOffLabel(b.drop_off_time);
  const dropOffField = (id: string) => (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-medium">
        {t('dropOffTime')}
      </label>
      <input
        id={id}
        name="dropOffTime"
        type="time"
        step={300}
        defaultValue={dropOff ?? defaultDropOff}
        aria-describedby={`${id}-hint`}
        aria-invalid={errorCode === 'time' || undefined}
        className={`${inputClass} max-w-48`}
      />
      <p id={`${id}-hint`} className="text-sm text-muted">
        {t('dropOffTimeHint', { time: defaultDropOff })}
      </p>
    </div>
  );
  const shareKind =
    notify === 'confirmed' && status === 'confirmed'
      ? 'confirmed'
      : notify === 'declined' && status === 'cancelled'
        ? 'declined'
        : notify === 'ready' && status === 'ready'
          ? 'ready'
          : null;
  const statusLink = config.features.statusPage ? await tenantPublicUrl(tenant.id, slug, `/status/${b.public_token}`) : null;
  const withStatus = (text: string) => (statusLink ? `${text} ${t('shareStatus', { link: statusLink })}` : text);
  const shareText =
    shareKind === 'confirmed'
      ? withStatus(
          priceText
            ? t('shareConfirmedPrice', { name: customer?.name ?? '', service: serviceName, when: shareWhen, price: priceText, business: config.name })
            : t('shareConfirmed', { name: customer?.name ?? '', service: serviceName, when: shareWhen, business: config.name }),
        )
      : shareKind === 'ready'
        ? withStatus(
            priceText
              ? t('shareReadyPrice', { name: customer?.name ?? '', service: serviceName, price: priceText, business: config.name })
              : t('shareReady', { name: customer?.name ?? '', service: serviceName, business: config.name }),
          )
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
    ...(dayBooking ? ([[t('dropOffRow'), dropOff ?? defaultDropOff]] as [string, string][]) : []),
    ...(b.staff ? ([[t('staff'), nameOf(b.staff)]] as [string, string][]) : []),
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
    <div className="flex max-w-2xl flex-col gap-8 px-4 py-6 md:px-10 md:py-10">
      <div>
        <a
          href={`/admin/${slug}/calendar?date=${calendarDate}`}
          className="inline-flex min-h-11 items-center font-semibold text-primary underline-offset-4 hover:underline"
        >
          ← {t('back')}
        </a>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className={pageTitle}>{customer?.name}</h1>
          <StatusBadge label={label} text={tStatus(label)} />
        </div>
      </div>

      {errorCode ? (
        <Alert>
          {errorCode === 'decided'
            ? t('alreadyDecided')
            : errorCode === 'price'
              ? t('priceInvalid')
              : errorCode === 'time'
                ? t('timeInvalid')
              : tErrors(errorCode === 'slot_taken' ? 'slot_taken' : 'generic')}
        </Alert>
      ) : null}

      {shareKind ? (
        <SharePanel
          title={shareKind === 'confirmed' ? t('notifyConfirmed') : shareKind === 'ready' ? t('notifyReady') : t('notifyDeclined')}
          text={shareText}
          phone={customer?.phone ?? ''}
          locale={locale}
        />
      ) : null}

      {status === 'pending' ? (
        <section className="flex flex-col gap-4 rounded-brand border-2 border-primary bg-primary-soft p-5">
          <div>
            <h2 className="text-lg font-semibold">{t('requestTitle')}</h2>
            <p className="mt-1 text-sm">{t('requestHint')}</p>
          </div>
          <form action={decideRequest} className="flex flex-col gap-4">
            <TargetFields slug={slug} id={b.id} />
            {priceField('request-price')}
            {dayBooking ? dropOffField('request-time') : null}
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                name="decision"
                value="confirm"
                className={`${bigButton} flex-1`}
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

      <DetailList rows={rows} />

      {statusLink ? (
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">{t('statusLinkTitle')}</h2>
          <p className="text-sm text-muted">{t('statusLinkHint')}</p>
          <div className="flex flex-wrap items-center gap-2">
            <a href={statusLink} target="_blank" rel="noopener" className="min-w-0 truncate font-medium text-primary underline-offset-4 hover:underline">
              {statusLink}
            </a>
            <CopyButton
              text={statusLink}
              label={t('copyLink')}
              doneLabel={t('copied')}
              className="inline-flex min-h-11 items-center justify-center rounded-brand border border-primary px-4 font-semibold text-primary hover:bg-primary-soft"
            />
          </div>
        </section>
      ) : null}

      <section>
        <h2 className="text-lg font-semibold">{t('status')}</h2>
        <p className="mt-1 text-sm text-muted">{t('statusHint')}</p>
        <form action={updateBookingStatus} className="mt-4">
          <TargetFields slug={slug} id={b.id} />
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
            <TargetFields slug={slug} id={b.id} />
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

      {dayBooking && status !== 'pending' && status !== 'cancelled' && status !== 'no_show' ? (
        <section>
          <form action={saveDropOffTime} className="flex flex-col gap-2">
            <TargetFields slug={slug} id={b.id} />
            {dropOffField('drop-off-time')}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                className="min-h-11 rounded-brand border border-primary px-5 font-semibold text-primary hover:bg-primary-soft"
              >
                {t('saveDropOffTime')}
              </button>
              {timeSaved ? (
                <span role="status" className="font-medium">
                  {t('dropOffSaved')}
                </span>
              ) : null}
            </div>
          </form>
        </section>
      ) : null}

      <section>
        <form action={saveInternalNote} className="flex flex-col gap-2">
          <TargetFields slug={slug} id={b.id} />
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
              className={primaryButton}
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
