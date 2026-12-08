import { getTranslations } from 'next-intl/server';
import { getServices } from '@/lib/tenant/get-tenant';
import { serviceFormatters } from './service-meta';
import { container, sectionTitle, sectionY, type SectionProps } from './types';

export async function PriceList({ tenant }: SectionProps) {
  const tSections = await getTranslations({ locale: tenant.config.defaultLocale, namespace: 'sections' });
  const [services, fmt] = await Promise.all([getServices(tenant.id), serviceFormatters(tenant)]);
  if (services.length === 0) return null;

  return (
    <section id="priceList" className={`${container} ${sectionY} scroll-mt-16`}>
      <h2 className={sectionTitle}>{tSections('priceList')}</h2>
      <ul className="mt-8 max-w-3xl divide-y divide-border border-y border-border">
        {services.map((s) => (
          <li key={s.id} className="flex items-baseline justify-between gap-4 py-4">
            <div>
              <h3 className="text-lg font-semibold normal-case">{s.name}</h3>
              <p className="text-sm text-muted">{fmt.duration(s)}</p>
            </div>
            <p className="shrink-0 font-bold">{fmt.price(s)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
