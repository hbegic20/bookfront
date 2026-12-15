import { getTranslations } from 'next-intl/server';
import { container, type SectionProps } from './types';

export async function Stats({ tenant }: SectionProps) {
  const { stats } = tenant.config.content;
  const tSections = await getTranslations({ locale: tenant.config.defaultLocale, namespace: 'sections' });
  if (stats.length === 0) return null;

  return (
    <section aria-labelledby="stats-title" className="border-b border-border">
      <h2 id="stats-title" className="sr-only">
        {tSections('stats')}
      </h2>
      <dl className={`${container} grid grid-cols-2 gap-y-10 py-12 md:flex md:justify-between md:py-14`}>
        {stats.map((s) => (
          <div key={s.label} className="reveal flex flex-col-reverse gap-1 px-2 md:flex-1 md:border-l md:border-border md:px-8 md:first:border-l-0 md:first:pl-0">
            <dt className="text-[15px] text-muted">{s.label}</dt>
            <dd className="font-heading text-[40px] leading-none font-bold tracking-tight text-primary md:text-[52px]">{s.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
