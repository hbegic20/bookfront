import { getTranslations } from 'next-intl/server';
import { ButtonLink } from '@/components/ui/button-link';
import { bookLabelKey, telHref } from '@/lib/tenant/display';
import { container, sectionTitle, type SectionProps } from './types';

export async function Cta({ tenant, basePath }: SectionProps) {
  const { config } = tenant;
  const locale = config.defaultLocale;
  const t = await getTranslations({ locale, namespace: 'home' });
  const tNav = await getTranslations({ locale, namespace: 'nav' });

  return (
    <section className={`${container} py-10 md:py-14`}>
      <div className="flex flex-col gap-8 rounded-brand bg-primary px-6 py-12 text-primary-fg md:flex-row md:items-center md:justify-between md:px-14 md:py-16">
        <div>
          <h2 className={sectionTitle}>{t('ctaTitle')}</h2>
          <p className="mt-3 text-lg">{t('ctaBody')}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href={`${basePath}/book`} variant="white">
            {tNav(bookLabelKey(config.booking.mode))}
          </ButtonLink>
          {config.contact.phone ? (
            <ButtonLink href={telHref(config.contact.phone)} variant="whiteOutline">
              {t('call', { phone: config.contact.phone })}
            </ButtonLink>
          ) : null}
        </div>
      </div>
    </section>
  );
}
