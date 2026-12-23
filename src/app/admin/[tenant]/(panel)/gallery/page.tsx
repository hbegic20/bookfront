import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { GalleryManager } from '@/components/admin/gallery-manager';
import { pageTitle } from '@/components/ui/styles';
import { getAdminSession, getMemberRole } from '@/lib/admin/session';
import { getGalleryItems, getTenant } from '@/lib/tenant/get-tenant';

export const instant = false;

export default async function GalleryPage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant: slug } = await params;
  const tenant = await getTenant(slug);
  if (!tenant) notFound();

  const { user } = await getAdminSession();
  if (!user || (await getMemberRole(tenant.id)) !== 'owner') notFound();

  const locale = tenant.config.defaultLocale;
  const [t, messages, items] = await Promise.all([
    getTranslations({ locale, namespace: 'admin.gallery' }),
    getMessages({ locale }),
    getGalleryItems(tenant.id),
  ]);
  const { features, sections } = tenant.config;

  return (
    <div className="flex max-w-5xl flex-col gap-6 px-4 py-6 md:px-10 md:py-10">
      <div>
        <h1 className={pageTitle}>{t('title')}</h1>
        <p className="mt-2 max-w-2xl text-muted">{t('intro')}</p>
      </div>
      <NextIntlClientProvider locale={locale} messages={{ admin: { gallery: (messages.admin as { gallery: object }).gallery } }}>
        <GalleryManager
          slug={slug}
          tenantId={tenant.id}
          items={items}
          visible={features.gallery && sections.includes('gallery')}
          publicHref={`/${slug}#gallery`}
        />
      </NextIntlClientProvider>
    </div>
  );
}
