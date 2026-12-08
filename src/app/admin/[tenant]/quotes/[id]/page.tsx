import Image from 'next/image';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { CopyButton } from '@/components/admin/copy-button';
import { QuoteReplyForm } from '@/components/admin/quote-reply-form';
import { shareLinks } from '@/lib/quote/share';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { priceLabel, telHref } from '@/lib/tenant/display';
import { getServices, getTenant } from '@/lib/tenant/get-tenant';
import { tenantPublicUrl } from '@/lib/tenant/public-url';
import { setQuoteStatus } from '../actions';
import { dateTools } from '../../date-tools';

export const instant = false;

type Joined<T> = T | T[] | null;
const one = <T,>(v: Joined<T>): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const shareButton =
  'inline-flex min-h-11 items-center justify-center rounded-brand border border-primary px-4 font-semibold text-primary hover:bg-primary-soft';
const quietButton =
  'min-h-11 rounded-brand border border-border px-4 font-semibold text-fg hover:border-primary';

export default async function QuotePage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string; id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const [{ tenant: slug, id }, { error: errorCode }] = await Promise.all([params, searchParams]);
  if (!UUID.test(id)) notFound();
  const tenant = await getTenant(slug);
  if (!tenant || !tenant.config.features.quoteRequests) notFound();

  const { config } = tenant;
  const locale = config.defaultLocale;
  const supabase = await createSupabaseServerClient();
  const { data: q } = await supabase
    .from('quote_requests')
    .select(
      'id, created_at, vehicle, message, photo_paths, status, quoted_price, quoted_days, service_id, public_token, booking_id, customers(name, phone, email), services(name), bookings(start_date)',
    )
    .eq('id', id)
    .eq('tenant_id', tenant.id)
    .maybeSingle();
  if (!q) notFound();

  const [t, tDash, dates, services, signed] = await Promise.all([
    getTranslations({ locale, namespace: 'admin.quotes' }),
    getTranslations({ locale, namespace: 'admin.dashboard' }),
    dateTools(tenant),
    getServices(tenant.id),
    q.photo_paths?.length
      ? supabase.storage.from('quote-photos').createSignedUrls(q.photo_paths, 3600)
      : Promise.resolve({ data: [] as { signedUrl: string | null }[] }),
  ]);
  const customer = one(q.customers as Joined<{ name: string; phone: string; email: string | null }>);
  const photos = (signed.data ?? []).map((p) => p.signedUrl).filter((u): u is string => Boolean(u));
  const dayServices = services.filter((s) => s.duration_days);
  const offerOpen = q.status === 'new' || q.status === 'quoted';

  let share: { text: string; links: ReturnType<typeof shareLinks> } | null = null;
  if (q.status === 'quoted' && q.quoted_price !== null && q.quoted_days) {
    const link = await tenantPublicUrl(tenant.id, slug, `/offer/${q.public_token}`);
    const price = priceLabel(Number(q.quoted_price), Number(q.quoted_price), config.currency, locale);
    const text = t('shareText', {
      name: customer?.name ?? '',
      what: q.vehicle || t('yourCar'),
      service: one(q.services as Joined<{ name: string }>)?.name ?? '',
      price: price.kind === 'exact' ? price.price : '',
      days: tDash('days', { count: q.quoted_days }),
      link,
    });
    share = { text, links: shareLinks(customer?.phone ?? '', text) };
  }
  const bookedOn = one(q.bookings as Joined<{ start_date: string | null }>)?.start_date;

  const info: [string, React.ReactNode][] = [
    ...(q.vehicle ? ([[t('vehicle'), q.vehicle]] as [string, string][]) : []),
    ...(q.message ? ([[t('message'), q.message]] as [string, string][]) : []),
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
    ...(customer?.email ? ([[t('email'), customer.email]] as [string, string][]) : []),
    [t('received'), dates.stamp(q.created_at)],
  ];

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-6 md:px-8 md:py-10">
      <div>
        <a
          href={`/admin/${slug}/quotes${q.status === 'new' ? '' : `?status=${q.status}`}`}
          className="inline-flex min-h-11 items-center font-semibold text-primary underline-offset-4 hover:underline"
        >
          ← {t('back')}
        </a>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-[32px] leading-tight font-bold">{customer?.name}</h1>
          <span className="inline-flex items-center rounded-full bg-status-waiting-bg px-2.5 py-1 text-[13px] font-semibold text-status-waiting-fg">
            {t(`status.${q.status}`)}
          </span>
        </div>
      </div>

      {errorCode ? (
        <p role="alert" className="rounded-brand border border-primary bg-primary-soft px-4 py-3 font-medium">
          {t('invalid')}
        </p>
      ) : null}

      <section>
        <h2 className="mb-3 text-lg font-semibold">{t('photos')}</h2>
        {photos.length ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos.map((url, i) => (
              <li key={url}>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener"
                  aria-label={t('openPhoto', { n: i + 1 })}
                  className="relative block aspect-square overflow-hidden rounded-brand bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <Image
                    src={url}
                    alt=""
                    fill
                    loading={i === 0 ? 'eager' : 'lazy'}
                    sizes="(min-width: 640px) 240px, 50vw"
                    className="object-cover"
                  />
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">{t('noPhotos')}</p>
        )}
      </section>

      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 rounded-brand bg-surface p-5">
        {info.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted">{k}</dt>
            <dd className="font-medium break-words whitespace-pre-line">{v}</dd>
          </div>
        ))}
      </dl>

      {q.status === 'accepted' ? (
        <section className="rounded-brand bg-primary p-5 text-primary-fg">
          <p className="text-lg font-semibold">
            {t('acceptedInfo', { date: bookedOn ? dates.long(bookedOn) : '' })}
          </p>
          {q.booking_id ? (
            <a
              href={`/admin/${slug}/bookings/${q.booking_id}`}
              className="mt-3 inline-flex min-h-11 items-center rounded-brand bg-bg px-4 font-semibold text-primary"
            >
              {t('openBooking')}
            </a>
          ) : null}
        </section>
      ) : null}

      {share ? (
        <section className="flex flex-col gap-3 rounded-brand border-2 border-primary p-5">
          <p className="font-semibold">{t('offerReady')}</p>
          <p className="rounded-brand bg-surface p-3 text-sm break-words">{share.text}</p>
          <div className="flex flex-wrap gap-2">
            <a href={share.links.viber} className={shareButton}>
              {t('viber')}
            </a>
            <a href={share.links.whatsapp} target="_blank" rel="noopener" className={shareButton}>
              {t('whatsapp')}
            </a>
            <a href={share.links.sms} className={shareButton}>
              {t('sms')}
            </a>
            <CopyButton text={share.text} label={t('copy')} doneLabel={t('copied')} className={shareButton} />
          </div>
        </section>
      ) : null}

      {offerOpen && config.booking.mode === 'day_capacity' ? (
        <section>
          <h2 className="text-lg font-semibold">{t('reply')}</h2>
          <p className="mt-1 mb-4 text-sm text-muted">{t('replyHint')}</p>
          <QuoteReplyForm
            slug={slug}
            id={q.id}
            services={dayServices.map((s) => ({ id: s.id, name: s.name, days: s.duration_days ?? 1 }))}
            serviceId={q.service_id}
            price={q.quoted_price === null ? '' : String(q.quoted_price)}
            days={q.quoted_days}
            labels={{
              service: t('service'),
              price: t('price', { currency: config.currency }),
              days: t('days'),
              submit: q.status === 'quoted' ? t('updateOffer') : t('saveOffer'),
              invalid: t('invalid'),
            }}
          />
        </section>
      ) : null}

      {q.status !== 'accepted' ? (
        <form action={setQuoteStatus}>
          <input type="hidden" name="slug" value={slug} />
          <input type="hidden" name="id" value={q.id} />
          {q.status === 'declined' ? (
            <>
              <p className="mb-3 text-muted">{t('declinedInfo')}</p>
              <button type="submit" name="status" value="new" className={quietButton}>
                {t('reopen')}
              </button>
            </>
          ) : (
            <button type="submit" name="status" value="declined" className={quietButton}>
              {t('decline')}
            </button>
          )}
        </form>
      ) : null}

    </div>
  );
}
