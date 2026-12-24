import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { ContentForm } from '@/components/admin/content-form';
import { pageTitle } from '@/components/ui/styles';
import { contactPatch } from '@/lib/admin/content';
import { getAdminSession, getMemberRole } from '@/lib/admin/session';
import { getTenant } from '@/lib/tenant/get-tenant';

export const instant = false;

export default async function ContentPage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant: slug } = await params;
  const tenant = await getTenant(slug);
  if (!tenant) notFound();

  const { user } = await getAdminSession();
  if (!user || (await getMemberRole(tenant.id)) !== 'owner') notFound();

  const locale = tenant.config.defaultLocale;
  const [t, messages] = await Promise.all([
    getTranslations({ locale, namespace: 'admin.content' }),
    getMessages({ locale }),
  ]);

  return (
    <div className="flex max-w-4xl flex-col gap-6 px-4 py-6 md:px-10 md:py-10">
      <div>
        <h1 className={pageTitle}>{t('title')}</h1>
        <p className="mt-2 max-w-2xl text-muted">{t('intro')}</p>
      </div>
      <NextIntlClientProvider locale={locale} messages={{ admin: { content: (messages.admin as { content: object }).content } }}>
        <ContentForm slug={slug} publicHref={`/${slug}`} initial={tenant.config.content} initialContact={contactPatch(tenant.config.contact)} />
      </NextIntlClientProvider>
    </div>
  );
}
