import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { VideoManager } from '@/components/admin/video-manager';
import { pageTitle } from '@/components/ui/styles';
import { getAdminSession, getMemberRole } from '@/lib/admin/session';
import { getTenant, getVideos } from '@/lib/tenant/get-tenant';

export const instant = false;

export default async function VideosPage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant: slug } = await params;
  const tenant = await getTenant(slug);
  if (!tenant) notFound();

  const { user } = await getAdminSession();
  if (!user || (await getMemberRole(tenant.id)) !== 'owner') notFound();

  const locale = tenant.config.defaultLocale;
  const [t, messages, videos] = await Promise.all([
    getTranslations({ locale, namespace: 'admin.videos' }),
    getMessages({ locale }),
    getVideos(tenant.id),
  ]);

  return (
    <div className="flex max-w-5xl flex-col gap-6 px-4 py-6 md:px-10 md:py-10">
      <div>
        <h1 className={pageTitle}>{t('title')}</h1>
        <p className="mt-2 max-w-2xl text-muted">{t('intro')}</p>
      </div>
      <NextIntlClientProvider locale={locale} messages={{ admin: { videos: (messages.admin as { videos: object }).videos } }}>
        <VideoManager
          slug={slug}
          tenantId={tenant.id}
          videos={videos}
          visible={tenant.config.sections.includes('videos')}
          publicHref={`/${slug}#videos`}
        />
      </NextIntlClientProvider>
    </div>
  );
}
