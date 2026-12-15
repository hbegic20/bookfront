import { getTranslations } from 'next-intl/server';
import { OpeningHoursList } from '@/components/layout/opening-hours-list';
import { ButtonLink } from '@/components/ui/button-link';
import { bookLabelKey } from '@/lib/tenant/display';
import { getServices, getWorkingHours } from '@/lib/tenant/get-tenant';
import { serviceFormatters } from './service-meta';
import { container, sectionTitle, sectionY, type SectionProps } from './types';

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
      <h2 className={sectionTitle}>{tSections('priceList')}</h2>
      <div className="mt-8 grid items-start gap-10 lg:grid-cols-[1fr_360px] lg:gap-16">
        <ul className="divide-y divide-border border-y border-border">
          {services.map((s) => (
            <li key={s.id} className="flex items-baseline justify-between gap-4 py-5">
              <div>
                <h3 className="text-lg font-semibold normal-case">{s.name}</h3>
                <p className="text-sm text-muted">{fmt.duration(s)}</p>
              </div>
              <p className={`shrink-0 ${s.price_from === null ? 'text-sm text-muted' : 'text-lg font-bold'}`}>{fmt.price(s)}</p>
            </li>
          ))}
        </ul>
        <aside className="reveal rounded-brand bg-surface p-7 lg:sticky lg:top-24">
          <h3 className="text-[13px] font-semibold tracking-[0.08em] text-muted uppercase">{t('contactHours')}</h3>
          <OpeningHoursList hours={hours} locale={locale} className="mt-4" valueClassName="font-semibold" />
          <ButtonLink href={`${basePath}/book`} className="mt-7 w-full">
            {tNav(bookLabelKey(config.booking.mode))}
          </ButtonLink>
        </aside>
      </div>
    </section>
  );
}
