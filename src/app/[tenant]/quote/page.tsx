import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { QuoteForm } from '@/components/booking/quote-form';
import { getBasePath } from '@/lib/tenant/base-path';
import { getTenant } from '@/lib/tenant/get-tenant';

export const instant = false;

type Props = { params: Promise<{ tenant: string }> };

export default async function QuotePage({ params }: Props) {
  const { tenant: slug } = await params;
  const tenant = await getTenant(slug);
  if (!tenant || !tenant.config.features.quoteRequests) notFound();

  const locale = tenant.config.defaultLocale;
  const [basePath, messages] = await Promise.all([getBasePath(slug), getMessages({ locale })]);

  return (
    <NextIntlClientProvider
      locale={locale}
      messages={{ quote: messages.quote, booking: messages.booking, errors: messages.errors }}
    >
      <QuoteForm slug={slug} tenantId={tenant.id} tenantName={tenant.config.name} basePath={basePath} />
    </NextIntlClientProvider>
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tenant: slug } = await params;
  const tenant = await getTenant(slug);
  if (!tenant) return {};
  const t = await getTranslations({ locale: tenant.config.defaultLocale, namespace: 'quote' });
  return { title: `${t('title')} · ${tenant.config.name}` };
}
