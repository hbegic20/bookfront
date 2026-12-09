import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { BrandSettingsForm } from '@/components/admin/brand-settings-form';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getTenant } from '@/lib/tenant/get-tenant';

export const instant = false;

export default async function BrandPage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant: slug } = await params;
  const tenant = await getTenant(slug);
  if (!tenant) notFound();

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: membership } = await supabase
    .from('tenant_members')
    .select('role')
    .eq('tenant_id', tenant.id)
    .eq('user_id', user?.id ?? '')
    .maybeSingle();
  if (membership?.role !== 'owner') notFound();

  const locale = tenant.config.defaultLocale;
  const [t, messages] = await Promise.all([
    getTranslations({ locale, namespace: 'admin.brand' }),
    getMessages({ locale }),
  ]);
  const { config } = tenant;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      <div>
        <h1 className="text-[32px] leading-tight font-bold">{t('title')}</h1>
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
