import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { BrandSettingsForm } from '@/components/admin/brand-settings-form';
import { pageTitle } from '@/components/ui/styles';
import { getAdminSession, getMemberRole } from '@/lib/admin/session';
import { getTenant } from '@/lib/tenant/get-tenant';

export const instant = false;

export default async function BrandPage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant: slug } = await params;
  const tenant = await getTenant(slug);
  if (!tenant) notFound();

  const { user } = await getAdminSession();
  if (!user || (await getMemberRole(tenant.id)) !== 'owner') notFound();

  const locale = tenant.config.defaultLocale;
  const [t, messages] = await Promise.all([
    getTranslations({ locale, namespace: 'admin.brand' }),
    getMessages({ locale }),
  ]);
  const { config } = tenant;

  return (
    <div className="flex max-w-6xl flex-col gap-6 px-4 py-6 md:px-10 md:py-10">
      <div>
        <h1 className={pageTitle}>{t('title')}</h1>
        <p className="mt-2 max-w-2xl text-muted">{t('intro')}</p>
      </div>
      <NextIntlClientProvider locale={locale} messages={{ admin: { brand: (messages.admin as { brand: object }).brand } }}>
        <BrandSettingsForm
          slug={slug}
          tenantId={tenant.id}
          name={config.name}
          headline={config.content.headline}
          initial={{ theme: config.theme, logo: config.logo }}
        />
      </NextIntlClientProvider>
    </div>
  );
}
