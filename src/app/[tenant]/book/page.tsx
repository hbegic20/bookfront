import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { BookingFlow, type ServiceOption } from '@/components/booking/booking-flow';
import { serviceFormatters } from '@/components/sections/service-meta';
import { getBasePath } from '@/lib/tenant/base-path';
import { bookLabelKey } from '@/lib/tenant/display';
import { getServices, getStaff, getTenant } from '@/lib/tenant/get-tenant';
import { loadDayModeData, loadSlotModeData } from './data';

export const instant = false;

type Props = { params: Promise<{ tenant: string }> };

export default async function BookPage({ params, searchParams }: Props & { searchParams: Promise<{ service?: string }> }) {
  const [{ tenant: slug }, query] = await Promise.all([params, searchParams]);
  const tenant = await getTenant(slug);
  if (!tenant) notFound();

  const { config } = tenant;
  const locale = config.defaultLocale;
  const isDay = config.booking.mode === 'day_capacity';
  const now = new Date();
  const [basePath, allServices, staff, fmt, messages, dayData] = await Promise.all([
    getBasePath(slug),
    getServices(tenant.id),
    isDay ? Promise.resolve([]) : getStaff(tenant.id),
    serviceFormatters(tenant),
    getMessages({ locale }),
    isDay ? loadDayModeData(tenant, now) : null,
  ]);
  const slotData = isDay ? null : await loadSlotModeData(tenant, staff.map((s) => s.id), now);

  const services: ServiceOption[] = allServices
    .filter((s) => (isDay ? s.duration_days : s.duration_minutes))
    .map((s) => ({
      id: s.id,
      name: s.name,
      description: s.description,
      duration: fmt.duration(s),
      price: fmt.price(s),
      durationDays: s.duration_days,
      durationMinutes: s.duration_minutes,
    }));

  return (
    <NextIntlClientProvider locale={locale} messages={{
        booking: messages.booking,
        errors: messages.errors,
        weekdays: messages.weekdays,
        weekdaysLong: messages.weekdaysLong,
        months: messages.months,
        quote: messages.quote,
      }}>
      <BookingFlow
        slug={slug}
        basePath={basePath}
        tenantName={config.name}
        mode={config.booking.mode}
        timezone={config.timezone}
        dropOffTime={config.booking.mode === 'day_capacity' ? config.booking.dropOffTime : ''}
        showStaffPicker={config.features.staffPicker}
        services={services}
        initialServiceId={services.some((s) => s.id === query.service) ? query.service! : null}
        staff={staff.map((s) => ({ id: s.id, name: s.name, bio: s.bio }))}
        dayData={dayData}
        slotData={slotData}
        quoteHref={config.features.quoteRequests ? `${basePath}/quote` : null}
        statusPage={config.features.statusPage}
      />
    </NextIntlClientProvider>
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tenant: slug } = await params;
  const tenant = await getTenant(slug);
  if (!tenant) return {};
  const t = await getTranslations({ locale: tenant.config.defaultLocale, namespace: 'nav' });
  return { title: `${t(bookLabelKey(tenant.config.booking.mode))} · ${tenant.config.name}` };
}
