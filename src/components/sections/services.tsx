import { ArrowRight, ChevronRight, Clock } from 'lucide-react';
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
  const quoteHref = tenant.config.features.quoteRequests ? `${basePath}/quote` : null;

  return (
    <section id="services" className={`${container} ${sectionY} scroll-mt-16`}>
      <SectionHeader
        title={tSections('services')}
        aside={
          quoteHref ? (
            <a
              href={quoteHref}
              className="group inline-flex min-h-11 items-center gap-2 font-semibold text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {tQuote('link')}
              <ArrowRight aria-hidden="true" size={18} className="transition-transform motion-safe:group-hover:translate-x-1" />
            </a>
          ) : null
        }
      />
      <SpotlightList className="mt-8 grid gap-3 md:mt-12 md:gap-5 md:[grid-template-columns:repeat(auto-fill,minmax(260px,1fr))]">
        {services.map((s, i) => {
          const duration = fmt.duration(s);
          const bookable = Boolean(tenant.config.booking.mode === 'day_capacity' ? s.duration_days : s.duration_minutes);
          const href = bookable ? `${basePath}/book?service=${s.id}` : quoteHref;
          const Card = href ? 'a' : 'div';
          return (
            <li
              key={s.id}
              className="reveal spotlight group relative overflow-hidden rounded-brand border border-border bg-bg transition duration-300 hover:border-primary/40 hover:shadow-[0_24px_48px_-24px_color-mix(in_oklab,var(--color-primary)_45%,transparent)] motion-safe:md:hover:-translate-y-1"
            >
              <span
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-primary transition-transform duration-500 group-hover:scale-x-100"
              />
              <Card
                href={href ?? undefined}
                className="relative flex h-full items-center gap-4 p-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary md:flex-col md:items-stretch md:gap-0 md:p-7"
              >
                <span aria-hidden="true" className="self-start font-heading text-sm font-bold tracking-widest text-primary max-md:pt-1">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <h3 className="text-[18px] leading-snug font-semibold md:mt-3 md:text-[22px]">{s.name}</h3>
                  {s.description ? (
                    <p className="mt-1 line-clamp-2 text-[15px] leading-relaxed text-muted md:mt-2 md:line-clamp-none md:flex-1 md:text-base">
                      {s.description}
                    </p>
                  ) : null}
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 md:mt-8 md:justify-between md:border-t md:border-border md:pt-5">
                    {duration ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-[13px] font-medium text-fg">
                        <Clock aria-hidden="true" size={14} className="text-primary" />
                        {duration}
                      </span>
                    ) : null}
                    <span className={s.price_from === null ? 'text-sm text-muted' : 'font-bold md:text-lg'}>{fmt.price(s)}</span>
                  </div>
                </div>
                {href ? (
                  <ChevronRight aria-hidden="true" size={20} className="shrink-0 text-primary md:hidden" />
                ) : null}
              </Card>
            </li>
          );
        })}
      </SpotlightList>
    </section>
  );
}
