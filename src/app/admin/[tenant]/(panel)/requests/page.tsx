import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { TargetFields } from '@/components/admin/target-fields';
import { Alert } from '@/components/ui/alert';
import { inputClass } from '@/components/booking/field';
import { pageTitle, primaryButton, secondaryButton } from '@/components/ui/styles';
import { dropOffLabel } from '@/lib/admin/drop-off';
import { suggestedPrice } from '@/lib/admin/price';
import { customerOf, nameOf } from '@/lib/admin/rows';
import { zonedParts } from '@/lib/booking';
import { one, type Joined } from '@/lib/supabase/joined';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { telHref } from '@/lib/tenant/display';
import { getTenant } from '@/lib/tenant/get-tenant';
import { capitalize } from '@/lib/text';
import { decideRequest } from '../bookings/actions';
import { dateTools } from '@/lib/tenant/date-tools';
import Link from 'next/link';
import { SubmitButton } from '@/components/admin/submit-button';

export const instant = false;

export default async function RequestsPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{ error?: string; id?: string }>;
}) {
  const [{ tenant: slug }, query] = await Promise.all([params, searchParams]);
  const tenant = await getTenant(slug);
  if (!tenant) notFound();

  const { config } = tenant;
  const locale = config.defaultLocale;
  const [t, tDash, tBooking, dates] = await Promise.all([
    getTranslations({ locale, namespace: 'admin.requests' }),
    getTranslations({ locale, namespace: 'admin.dashboard' }),
    getTranslations({ locale, namespace: 'admin.booking' }),
    dateTools(tenant),
  ]);
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('bookings')
    .select('id, start_date, starts_at, drop_off_time, created_at, customer_note, price, services(name, price_from, price_to), staff(name), customers(name, phone)')
    .eq('tenant_id', tenant.id)
    .eq('status', 'pending')
    .order('start_date', { ascending: true, nullsFirst: false })
    .order('starts_at', { ascending: true, nullsFirst: false })
    .limit(200);
  if (error) throw error;

  const now = new Date();
  const today = zonedParts(now, config.timezone).date;
  const dayBooking = config.booking.mode === 'day_capacity';
  const defaultDropOff = config.booking.mode === 'day_capacity' ? config.booking.dropOffTime : '';

  return (
    <div className="flex max-w-3xl flex-col gap-6 px-4 py-6 md:px-10 md:py-10">
      <div>
        <h1 className={pageTitle}>{t('title')}</h1>
        <p className="mt-2 text-muted">{t('intro')}</p>
      </div>

      {(data ?? []).length === 0 ? (
        <p className="rounded-brand border border-dashed border-border px-4 py-6 text-center text-muted">{t('empty')}</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {(data ?? []).map((b) => {
            const customer = customerOf(b.customers);
            const staff = nameOf(b.staff);
            const service = one(b.services as Joined<{ name: string; price_from: number | null; price_to: number | null }>);
            const when = dates.bookingWhen(b);
            const past = b.start_date ? b.start_date < today : b.starts_at ? new Date(b.starts_at) < now : false;
            const priceError = query.error === 'price' && query.id === b.id;
            const timeError = query.error === 'time' && query.id === b.id;
            return (
              <li
                key={b.id}
                id={`request-${b.id}`}
                className={`flex scroll-mt-6 flex-col gap-3 rounded-brand border p-4 md:p-5 ${priceError || timeError ? 'border-primary' : 'border-border'}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link
                      href={`/admin/${slug}/bookings/${b.id}`}
                      className="text-lg font-semibold underline-offset-4 hover:text-primary hover:underline"
                    >
                      {customer.name}
                    </Link>
                    <p className="font-medium">{capitalize(when)}</p>
                    <p className="text-sm text-muted">
                      {[service?.name, staff].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  <p className="text-sm text-muted">{t('received', { when: dates.stamp(b.created_at) })}</p>
                </div>
                {b.customer_note ? (
                  <p className="rounded-brand bg-surface px-3 py-2 text-sm whitespace-pre-line">{b.customer_note}</p>
                ) : null}
                {past ? <p className="text-sm font-semibold">{t('past')}</p> : null}
                {priceError ? <Alert>{tBooking('priceInvalid')}</Alert> : null}
                {timeError ? <Alert>{tBooking('timeInvalid')}</Alert> : null}
                <form action={decideRequest} className="flex flex-wrap items-end gap-2">
                  <TargetFields slug={slug} id={b.id} />
                  <input type="hidden" name="back" value="requests" />
                  <div className="flex flex-col gap-1">
                    <label htmlFor={`price-${b.id}`} className="text-sm font-medium">
                      {t('price', { currency: config.currency })}
                    </label>
                    <input
                      id={`price-${b.id}`}
                      name="price"
                      inputMode="decimal"
                      aria-label={t('priceFor', { name: customer.name })}
                      aria-invalid={priceError || undefined}
                      defaultValue={suggestedPrice(
                        b.price === null ? null : Number(b.price),
                        service?.price_from ?? null,
                        service?.price_to ?? null,
                        locale,
                      )}
                      className={`${inputClass} w-32`}
                    />
                  </div>
                  {dayBooking && b.start_date ? (
                    <div className="flex flex-col gap-1">
                      <label htmlFor={`time-${b.id}`} className="text-sm font-medium">
                        {t('dropOffTime')}
                      </label>
                      <input
                        id={`time-${b.id}`}
                        name="dropOffTime"
                        type="time"
                        step={300}
                        aria-label={t('dropOffTimeFor', { name: customer.name })}
                        aria-invalid={timeError || undefined}
                        defaultValue={dropOffLabel(b.drop_off_time) ?? defaultDropOff}
                        className={`${inputClass} w-32`}
                      />
                    </div>
                  ) : null}
                  <SubmitButton
                    name="decision"
                    value="confirm"
                    aria-label={t('confirmFor', { name: customer.name })}
                    className={primaryButton}
                  >
                    {t('confirm')}
                  </SubmitButton>
                  <SubmitButton
                    name="decision"
                    value="decline"
                    aria-label={t('declineFor', { name: customer.name })}
                    className={secondaryButton}
                  >
                    {t('decline')}
                  </SubmitButton>
                  {customer.phone ? (
                    <a
                      href={telHref(customer.phone)}
                      className="ml-auto inline-flex min-h-11 items-center font-semibold text-primary underline-offset-4 hover:underline"
                    >
                      {tDash('call', { name: customer.name })}
                    </a>
                  ) : null}
                </form>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
