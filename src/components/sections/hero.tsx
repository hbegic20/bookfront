import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { LogoMark } from '@/components/brand/logo-mark';
import { ButtonLink } from '@/components/ui/button-link';
import { publicStorageUrl } from '@/lib/supabase/storage-url';
import { bookLabelKey, splitHeadline } from '@/lib/tenant/display';
import { getGalleryPairs } from '@/lib/tenant/get-tenant';
import { container, type SectionProps } from './types';

export async function Hero({ tenant, basePath }: SectionProps) {
  const { config } = tenant;
  const locale = config.defaultLocale;
  const [t, tNav, pairs] = await Promise.all([
    getTranslations({ locale, namespace: 'home' }),
    getTranslations({ locale, namespace: 'nav' }),
    config.features.gallery ? getGalleryPairs(tenant.id) : [],
  ]);
  const photo = pairs[0];
  const [lead, accent] = splitHeadline(config.content.headline || config.name);
  const servicesAnchor = config.sections.find((s) => s === 'services' || s === 'priceList');

  return (
    <section className={`${container} grid items-center gap-10 py-12 md:grid-cols-[1.1fr_1fr] md:gap-14 md:py-20`}>
      <div>
        {config.content.eyebrow ? (
          <p className="mb-5 inline-flex rounded-full bg-primary px-3 py-1 text-[13px] font-semibold text-primary-fg">
            {config.content.eyebrow}
          </p>
        ) : null}
        <h1 className="text-[40px] leading-[1.05] font-bold tracking-tight md:text-[60px]">
          {lead}
          <span className="text-primary">{accent}</span>
        </h1>
        {config.content.subheadline ? (
          <p className="mt-5 max-w-[34rem] text-lg leading-relaxed text-muted">{config.content.subheadline}</p>
        ) : null}
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href={`${basePath}/book`}>{tNav(bookLabelKey(config.booking.mode))}</ButtonLink>
          {servicesAnchor ? (
            <ButtonLink href={`#${servicesAnchor}`} variant="secondary">
              {t('viewServices')}
            </ButtonLink>
          ) : null}
        </div>
      </div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-brand bg-ink md:aspect-[5/6]">
        {photo ? (
          <Image
            src={publicStorageUrl('gallery', photo.after)}
            alt={t('beforeAfterAlt', { label: t('after'), key: photo.key })}
            fill
            priority
            sizes="(min-width: 768px) 45vw, 100vw"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <LogoMark config={config} tone="onInk" size={128} />
          </div>
        )}
      </div>
    </section>
  );
}
