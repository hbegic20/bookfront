import { getTranslations } from 'next-intl/server';
import { OpeningHoursList } from '@/components/layout/opening-hours-list';
import { ButtonLink } from '@/components/ui/button-link';
import { bookLabelKey } from '@/lib/tenant/display';
import { getServices, getWorkingHours } from '@/lib/tenant/get-tenant';
import { SectionHeader } from './section-header';
import { serviceFormatters } from './service-meta';
import { container, sectionY, type SectionProps } from './types';

export async function PriceList({ tenant, basePath }: SectionProps) {
  const { config } = tenant;
  const locale = config.defaultLocale;
  const [tSections, t, tNav, services, hours, fmt] = await Promise.all([
    getTranslations({ locale, namespace: 'sections' }),
    getTranslations({ locale, namespace: 'home' }),
    getTranslations({ locale, namespace: 'nav' }),
    getServices(tenant.id),
    getWorkingHours(tenant.id),
    serviceFormatters(tenant),
  ]);
  if (services.length === 0) return null;

  return (
    <section id="priceList" className={`${container} ${sectionY} scroll-mt-16`}>
      <SectionHeader title={tSections('priceList')} />
      <div className="mt-12 grid items-start gap-10 lg:grid-cols-[1fr_380px] lg:gap-16">
        <ul>
          {services.map((s) => (
            <li
              key={s.id}
              className="reveal group relative -mx-4 rounded-brand px-4 py-5 transition-colors duration-300 hover:bg-surface"
            >
              <span
                aria-hidden="true"
                className="absolute top-1/2 left-0 h-0 w-1 -translate-y-1/2 rounded-full bg-primary transition-all duration-300 group-hover:h-3/5"
              />
              <div className="flex items-baseline gap-4">
                <h3 className="text-lg font-semibold normal-case md:text-xl">{s.name}</h3>
                <span aria-hidden="true" className="min-w-6 flex-1 -translate-y-1 border-b-2 border-dotted border-border" />
                <p className={`shrink-0 ${s.price_from === null ? 'text-sm text-muted' : 'text-lg font-bold text-primary md:text-xl'}`}>
                  {fmt.price(s)}
                </p>
              </div>
              <p className="mt-1 text-sm text-muted">{fmt.duration(s)}</p>
            </li>
          ))}
        </ul>
        <aside className="reveal relative isolate overflow-hidden rounded-brand bg-ink p-8 text-bg shadow-2xl lg:sticky lg:top-24">
          <div aria-hidden="true" className="drift absolute -top-24 -right-24 -z-10 size-64 rounded-full bg-primary/50 blur-3xl" />
          <h3 className="text-[13px] font-semibold tracking-[0.08em] text-on-ink uppercase">{t('contactHours')}</h3>
          <OpeningHoursList hours={hours} locale={locale} className="mt-5 text-on-ink" valueClassName="font-semibold text-bg" />
          <ButtonLink href={`${basePath}/book`} variant="white" className="mt-8 min-h-12 w-full text-base">
            {tNav(bookLabelKey(config.booking.mode))}
          </ButtonLink>
        </aside>
      </div>
    </section>
  );
}
