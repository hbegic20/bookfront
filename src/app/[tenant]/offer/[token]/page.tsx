import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { OfferBooking } from '@/components/booking/offer-booking';
import { getBasePath } from '@/lib/tenant/base-path';
import { priceLabel } from '@/lib/tenant/display';
import { getTenant } from '@/lib/tenant/get-tenant';
import { loadDayModeData } from '../../book/data';

export const instant = false;

export const metadata: Metadata = { robots: { index: false, follow: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface Offer {
  tenant_slug: string;
  service_name: string | null;
  quoted_price: number | null;
  quoted_days: number | null;
  vehicle: string;
  status: 'new' | 'quoted' | 'accepted' | 'declined';
  start_date: string | null;
  customer_name: string;
}

export default async function OfferPage({ params }: { params: Promise<{ tenant: string; token: string }> }) {
  const { tenant: slug, token } = await params;
  if (!UUID.test(token)) notFound();
  const tenant = await getTenant(slug);
  if (!tenant || tenant.config.booking.mode !== 'day_capacity') notFound();

  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
  const { data: offer } = await db.rpc('get_quote_offer', { p_token: token }).maybeSingle<Offer>();
  if (!offer || offer.tenant_slug !== slug) notFound();

  const { config } = tenant;
  const locale = config.defaultLocale;
  const [basePath, messages, t, tHome, dayData] = await Promise.all([
    getBasePath(slug),
    getMessages({ locale }),
    getTranslations({ locale, namespace: 'offer' }),
    getTranslations({ locale, namespace: 'home' }),
    offer.status === 'quoted' ? loadDayModeData(tenant, new Date()) : Promise.resolve(null),
  ]);
  const price =
    offer.quoted_price === null ? null : priceLabel(Number(offer.quoted_price), Number(offer.quoted_price), config.currency, locale);

  return (
    <NextIntlClientProvider
      locale={locale}
      messages={{
        offer: messages.offer,
        booking: messages.booking,
        errors: messages.errors,
        weekdays: messages.weekdays,
        weekdaysLong: messages.weekdaysLong,
        months: messages.months,
      }}
    >
      <OfferBooking
        slug={slug}
        token={token}
        basePath={basePath}
        tenantName={config.name}
        customerName={offer.customer_name}
        what={offer.vehicle || t('yourCar')}
        service={offer.service_name ?? ''}
        price={price?.kind === 'exact' ? price.price : ''}
        duration={offer.quoted_days ? tHome('days', { count: offer.quoted_days }) : ''}
        days={offer.quoted_days ?? 1}
        status={offer.status}
        bookedOn={offer.start_date}
        dropOffTime={config.booking.mode === 'day_capacity' ? config.booking.dropOffTime : ''}
        dayData={dayData}
      />
    </NextIntlClientProvider>
  );
}
