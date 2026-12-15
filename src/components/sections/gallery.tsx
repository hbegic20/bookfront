import { getTranslations } from 'next-intl/server';
import { publicStorageUrl } from '@/lib/supabase/storage-url';
import { getGalleryItems } from '@/lib/tenant/get-tenant';
import { GalleryGrid } from './gallery-grid';
import { container, sectionTitle, sectionY, type SectionProps } from './types';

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
    <section id="gallery" className="scroll-mt-16 bg-ink text-on-ink">
      <div className={`${container} ${sectionY}`}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className={`${sectionTitle} text-bg`}>{tSections('gallery')}</h2>
            <p className="mt-3 text-lg">{t('galleryIntro')}</p>
          </div>
          {photos.some((p) => p.before) ? <p className="text-sm">{t('galleryHint')}</p> : null}
        </div>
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
