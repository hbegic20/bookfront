import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { publicStorageUrl } from '@/lib/supabase/storage-url';
import { getGalleryPairs } from '@/lib/tenant/get-tenant';
import { container, sectionTitle, sectionY, type SectionProps } from './types';

const label = 'absolute top-3 left-3 rounded-full px-2.5 py-1 text-[12px] font-semibold';

export async function Gallery({ tenant }: SectionProps) {
  const locale = tenant.config.defaultLocale;
  const [t, tSections, pairs] = await Promise.all([
    getTranslations({ locale, namespace: 'home' }),
    getTranslations({ locale, namespace: 'sections' }),
    getGalleryPairs(tenant.id),
  ]);

  return (
    <section id="gallery" className="scroll-mt-16 bg-ink text-on-ink">
      <div className={`${container} ${sectionY}`}>
        <h2 className={`${sectionTitle} text-bg`}>{tSections('gallery')}</h2>
        <p className="mt-3 text-lg">{t('galleryIntro')}</p>
        <ul className="mt-10 grid gap-5 [grid-template-columns:repeat(auto-fill,minmax(300px,1fr))]">
          {pairs.map((p) => (
            <li key={p.key} className="grid grid-cols-2 overflow-hidden rounded-brand">
              {(['before', 'after'] as const).map((side) => (
                <figure key={side} className="relative aspect-square">
                  <Image
                    src={publicStorageUrl('gallery', p[side])}
                    alt={t('beforeAfterAlt', { label: t(side), key: p.key })}
                    fill
                    sizes="(min-width: 768px) 20vw, 50vw"
                    className="object-cover"
                  />
                  <figcaption className={`${label} ${side === 'after' ? 'bg-primary text-primary-fg' : 'bg-ink text-bg'}`}>
                    {t(side)}
                  </figcaption>
                </figure>
              ))}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
