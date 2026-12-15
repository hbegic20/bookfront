import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { publicStorageUrl } from '@/lib/supabase/storage-url';
import { getGalleryItems } from '@/lib/tenant/get-tenant';
import { container, sectionTitle, sectionY, type SectionProps } from './types';

const label = 'absolute top-3 left-3 rounded-full px-2.5 py-1 text-[12px] font-semibold';

export async function Gallery({ tenant }: SectionProps) {
  const locale = tenant.config.defaultLocale;
  const [t, tSections, items] = await Promise.all([
    getTranslations({ locale, namespace: 'home' }),
    getTranslations({ locale, namespace: 'sections' }),
    getGalleryItems(tenant.id),
  ]);

  return (
    <section id="gallery" className="scroll-mt-16 bg-ink text-on-ink">
      <div className={`${container} ${sectionY}`}>
        <h2 className={`${sectionTitle} text-bg`}>{tSections('gallery')}</h2>
        <p className="mt-3 text-lg">{t('galleryIntro')}</p>
        <ul className="mt-10 grid gap-5 [grid-template-columns:repeat(auto-fill,minmax(300px,1fr))]">
          {items.map((item, i) => (
            <li key={item.key} className="reveal relative grid aspect-[4/3] grid-cols-2 overflow-hidden rounded-brand">
              {item.before ? (
                (['before', 'after'] as const).map((side) => (
                  <figure key={side} className="relative">
                    <Image
                      src={publicStorageUrl('gallery', side === 'before' ? item.before! : item.after)}
                      alt={t('beforeAfterAlt', { label: t(side), n: i + 1 })}
                      fill
                      sizes="(min-width: 768px) 20vw, 50vw"
                      className="object-cover"
                    />
                    <figcaption className={`${label} ${side === 'after' ? 'bg-primary text-primary-fg' : 'bg-ink text-bg'}`}>
                      {t(side)}
                    </figcaption>
                  </figure>
                ))
              ) : (
                <figure className="relative col-span-2">
                  <Image
                    src={publicStorageUrl('gallery', item.after)}
                    alt={t('workAlt', { n: i + 1 })}
                    fill
                    sizes="(min-width: 768px) 40vw, 100vw"
                    className="object-cover"
                  />
                </figure>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
