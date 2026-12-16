import { ArrowRight, Phone } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { ButtonLink } from '@/components/ui/button-link';
import { bookLabelKey, telHref } from '@/lib/tenant/display';
import { container, type SectionProps } from './types';

export async function Cta({ tenant, basePath }: SectionProps) {
  const { config } = tenant;
  const locale = config.defaultLocale;
  const t = await getTranslations({ locale, namespace: 'home' });
  const tNav = await getTranslations({ locale, namespace: 'nav' });

  return (
    <section className={`${container} py-12 md:py-20`}>
      <div className="reveal relative isolate overflow-hidden rounded-brand bg-primary px-6 py-16 text-center text-primary-fg shadow-[0_40px_80px_-32px_color-mix(in_oklab,var(--color-primary)_70%,transparent)] md:px-14 md:py-24">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[linear-gradient(color-mix(in_oklab,var(--color-primary-fg)_10%,transparent)_1px,transparent_1px),linear-gradient(90deg,color-mix(in_oklab,var(--color-primary-fg)_10%,transparent)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_center,black_10%,transparent_70%)] [background-size:40px_40px]"
        />
        <div aria-hidden="true" className="drift absolute -top-32 -left-24 -z-10 size-96 rounded-full bg-primary-fg/25 blur-3xl" />
        <div
          aria-hidden="true"
          className="drift absolute -right-24 -bottom-40 -z-10 size-[28rem] rounded-full bg-ink/50 blur-3xl [animation-delay:-7s]"
        />
        <h2 className="mx-auto max-w-3xl text-[38px] leading-[1.02] font-bold tracking-tight text-balance md:text-[64px]">
          {t('ctaTitle')}
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-lg text-primary-fg/90 md:text-xl">{t('ctaBody')}</p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <ButtonLink href={`${basePath}/book`} variant="white" className="group min-h-13 px-7 text-base shadow-lg">
            {tNav(bookLabelKey(config.booking.mode))}
            <ArrowRight aria-hidden="true" size={18} className="transition-transform motion-safe:group-hover:translate-x-1" />
          </ButtonLink>
          {config.contact.phone ? (
            <ButtonLink href={telHref(config.contact.phone)} variant="whiteOutline" className="min-h-13 px-7 text-base">
              <Phone aria-hidden="true" size={18} />
              {t('call', { phone: config.contact.phone })}
            </ButtonLink>
          ) : null}
        </div>
      </div>
    </section>
  );
}
