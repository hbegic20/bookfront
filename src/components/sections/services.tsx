import { getTranslations } from 'next-intl/server';
import { getServices } from '@/lib/tenant/get-tenant';
import { serviceFormatters } from './service-meta';
import { container, sectionTitle, sectionY, type SectionProps } from './types';

export async function Services({ tenant }: SectionProps) {
  const tSections = await getTranslations({ locale: tenant.config.defaultLocale, namespace: 'sections' });
  const [services, fmt] = await Promise.all([getServices(tenant.id), serviceFormatters(tenant)]);
  if (services.length === 0) return null;

  return (
    <section id="services" className={`${container} ${sectionY} scroll-mt-16`}>
      <h2 className={sectionTitle}>{tSections('services')}</h2>
      <ul className="mt-10 grid gap-5 [grid-template-columns:repeat(auto-fill,minmax(260px,1fr))]">
        {services.map((s) => (
          <li key={s.id} className="flex flex-col rounded-brand border border-border bg-bg p-6">
            <h3 className="text-[21px] leading-snug font-semibold">{s.name}</h3>
            {s.description ? <p className="mt-2 leading-relaxed text-muted">{s.description}</p> : null}
            <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-6">
              <span className="rounded-full bg-surface px-3 py-1 text-[13px] font-medium text-fg">{fmt.duration(s)}</span>
              <span className="font-bold">{fmt.price(s)}</span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
