import { getTranslations } from 'next-intl/server';
import { isPortrait } from '@/lib/admin/videos';
import { publicStorageUrl } from '@/lib/supabase/storage-url';
import { getVideos } from '@/lib/tenant/get-tenant';
import { SectionHeader } from './section-header';
import { container, sectionY, type SectionProps } from './types';
import { VideoReel } from './video-reel';

export async function Videos({ tenant }: SectionProps) {
  const locale = tenant.config.defaultLocale;
  const [t, tSections, videos] = await Promise.all([
    getTranslations({ locale, namespace: 'home' }),
    getTranslations({ locale, namespace: 'sections' }),
    getVideos(tenant.id),
  ]);
  if (videos.length === 0) return null;

  return (
    <section id="videos" className="relative isolate scroll-mt-16 overflow-hidden bg-ink text-bg">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(color-mix(in_oklab,var(--color-bg)_12%,transparent)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_55%,black,transparent)] [background-size:26px_26px]"
      />
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-bg/25 to-transparent" />
      <div className={`${container} ${sectionY}`}>
        <SectionHeader title={tSections('videos')} intro={t('videosIntro')} tone="ink" />
        <VideoReel
          portrait={isPortrait(videos)}
          videos={videos.map((v, i) => ({
            key: v.key,
            src: publicStorageUrl('videos', v.src),
            poster: publicStorageUrl('videos', v.poster),
            caption: v.caption,
            play: v.caption ? t('videoPlayNamed', { caption: v.caption }) : `${t('videoPlay')} ${i + 1}`,
            show: t('videoShow', { n: i + 1 }),
          }))}
          labels={{
            watch: t('videoWatch'),
            close: t('videoClose'),
            prev: t('videoPrev'),
            next: t('videoNext'),
            counter: t.raw('galleryCounter') as string,
          }}
        />
      </div>
    </section>
  );
}
