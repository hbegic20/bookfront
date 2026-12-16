import { getTranslations } from 'next-intl/server';
import { InstagramIcon } from '@/components/brand/social-icons';
import { publicStorageUrl } from '@/lib/supabase/storage-url';
import { getGalleryItems } from '@/lib/tenant/get-tenant';
import { GalleryGrid } from './gallery-grid';
import { SectionHeader } from './section-header';
import { container, sectionY, type SectionProps } from './types';

export async function Gallery({ tenant }: SectionProps) {
  const locale = tenant.config.defaultLocale;
  const [t, tSections, items] = await Promise.all([
    getTranslations({ locale, namespace: 'home' }),
    getTranslations({ locale, namespace: 'sections' }),
    getGalleryItems(tenant.id),
  ]);

  const photos = items.map((item, i) => ({
    key: item.key,
    after: publicStorageUrl('gallery', item.after),
    before: item.before ? publicStorageUrl('gallery', item.before) : null,
    caption: item.caption,
    alt: item.caption
      ? item.before
        ? `${item.caption} (${t('after')})`
        : item.caption
      : item.before
        ? t('beforeAfterAlt', { label: t('after'), n: i + 1 })
        : t('workAlt', { n: i + 1 }),
    beforeAlt: item.before
      ? item.caption
        ? `${item.caption} (${t('before')})`
        : t('beforeAfterAlt', { label: t('before'), n: i + 1 })
      : null,
  }));

  return (
    <section id="gallery" className="relative isolate scroll-mt-16 overflow-hidden bg-ink text-on-ink">
      <div aria-hidden="true" className="drift absolute -top-40 -right-40 -z-10 size-[520px] rounded-full bg-primary/30 blur-3xl" />
      <div className={`${container} ${sectionY}`}>
        <SectionHeader
          title={tSections('gallery')}
          intro={t('galleryIntro')}
          tone="ink"
          aside={
            <div className="flex flex-col items-start gap-2 md:items-end">
              {photos.some((p) => p.before) ? <p className="text-sm text-on-ink">{t('galleryHint')}</p> : null}
              {tenant.config.social.instagram ? (
                <a
                  href={tenant.config.social.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 font-semibold text-bg underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bg"
                >
                  <InstagramIcon />
                  {t('galleryInstagram')}
                </a>
              ) : null}
            </div>
          }
        />
        <GalleryGrid
          photos={photos}
          labels={{
            before: t('before'),
            after: t('after'),
            open: t('galleryOpen'),
            close: t('galleryClose'),
            prev: t('galleryPrev'),
            next: t('galleryNext'),
            compare: t('galleryCompare'),
            showMore: t('galleryMore'),
            counter: t.raw('galleryCounter') as string,
          }}
        />
      </div>
    </section>
  );
}
