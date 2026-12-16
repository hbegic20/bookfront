import { ArrowRight, Clock } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { getServices } from '@/lib/tenant/get-tenant';
import { SectionHeader } from './section-header';
import { serviceFormatters } from './service-meta';
import { SpotlightList } from './spotlight';
import { container, sectionY, type SectionProps } from './types';

export async function Services({ tenant, basePath }: SectionProps) {
  const locale = tenant.config.defaultLocale;
  const [tSections, tQuote, services, fmt] = await Promise.all([
    getTranslations({ locale, namespace: 'sections' }),
    getTranslations({ locale, namespace: 'quote' }),
    getServices(tenant.id),
    serviceFormatters(tenant),
  ]);
  if (services.length === 0) return null;

  return (
    <section id="services" className={`${container} ${sectionY} scroll-mt-16`}>
      <SectionHeader
        title={tSections('services')}
        aside={
          tenant.config.features.quoteRequests ? (
            <a
              href={`${basePath}/quote`}
              className="group inline-flex min-h-11 items-center gap-2 font-semibold text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {tQuote('link')}
              <ArrowRight aria-hidden="true" size={18} className="transition-transform motion-safe:group-hover:translate-x-1" />
            </a>
          ) : null
        }
      />
      <SpotlightList className="mt-12 grid gap-5 [grid-template-columns:repeat(auto-fill,minmax(260px,1fr))]">
        {services.map((s, i) => {
          const duration = fmt.duration(s);
          return (
            <li
              key={s.id}
              className="reveal spotlight group relative flex flex-col overflow-hidden rounded-brand border border-border bg-bg p-7 transition duration-300 hover:border-primary/40 hover:shadow-[0_24px_48px_-24px_color-mix(in_oklab,var(--color-primary)_45%,transparent)] motion-safe:hover:-translate-y-1"
            >
              <span
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-primary transition-transform duration-500 group-hover:scale-x-100"
              />
              <span aria-hidden="true" className="relative font-heading text-sm font-bold tracking-widest text-primary">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3 className="relative mt-3 text-[22px] leading-snug font-semibold">{s.name}</h3>
              {s.description ? <p className="relative mt-2 flex-1 leading-relaxed text-muted">{s.description}</p> : null}
              <div className="relative mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
                {duration ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-[13px] font-medium text-fg">
                    <Clock aria-hidden="true" size={14} className="text-primary" />
                    {duration}
                  </span>
                ) : (
                  <span />
                )}
                <span className={s.price_from === null ? 'text-sm text-muted' : 'text-lg font-bold'}>{fmt.price(s)}</span>
              </div>
            </li>
          );
        })}
      </SpotlightList>
    </section>
  );
}
