import { getTranslations } from 'next-intl/server';
import { CountUp } from './count-up';
import { container, type SectionProps } from './types';

export async function Stats({ tenant }: SectionProps) {
  const { stats } = tenant.config.content;
  const tSections = await getTranslations({ locale: tenant.config.defaultLocale, namespace: 'sections' });
  if (stats.length === 0) return null;

  return (
    <section aria-labelledby="stats-title" className="relative isolate overflow-hidden bg-primary text-primary-fg">
      <h2 id="stats-title" className="sr-only">
        {tSections('stats')}
      </h2>
      <div aria-hidden="true" className="drift absolute -top-1/2 -left-24 -z-10 size-[520px] rounded-full bg-ink/30 blur-3xl" />
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary-fg/30 to-transparent" />
      <dl className={`${container} grid grid-cols-2 gap-y-10 py-12 md:flex md:justify-between md:py-20`}>
        {stats.map((s) => (
          <div
            key={s.label}
            className="reveal flex flex-col-reverse gap-3 px-2 min-w-0 md:flex-1 md:border-l md:border-primary-fg/20 md:px-5 lg:px-8 md:first:border-l-0 md:first:pl-0"
          >
            <dt className="text-[15px] leading-snug text-primary-fg">{s.label}</dt>
            <dd className="font-heading text-[clamp(2rem,9vw,3rem)] leading-none font-bold tracking-tight whitespace-nowrap text-primary-fg tabular-nums md:text-[clamp(2rem,4.6vw,4.25rem)]">
              <CountUp value={s.value} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
