import { getTranslations } from 'next-intl/server';
import { CountUp } from './count-up';
import { container, type SectionProps } from './types';

export async function Stats({ tenant }: SectionProps) {
  const { stats } = tenant.config.content;
  const tSections = await getTranslations({ locale: tenant.config.defaultLocale, namespace: 'sections' });
  if (stats.length === 0) return null;

  return (
    <section aria-labelledby="stats-title" className="relative isolate overflow-hidden bg-ink text-bg">
      <h2 id="stats-title" className="sr-only">
        {tSections('stats')}
      </h2>
      <div aria-hidden="true" className="drift absolute -top-1/2 -left-24 -z-10 size-[520px] rounded-full bg-primary/40 blur-3xl" />
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-bg/30 to-transparent" />
      <dl className={`${container} grid grid-cols-2 gap-y-12 py-14 md:flex md:justify-between md:py-20`}>
        {stats.map((s) => (
          <div
            key={s.label}
            className="reveal flex flex-col-reverse gap-3 px-2 md:flex-1 md:border-l md:border-bg/15 md:px-8 md:first:border-l-0 md:first:pl-0"
          >
            <dt className="text-[15px] leading-snug text-on-ink">{s.label}</dt>
            <dd className="bg-gradient-to-b from-bg to-on-ink bg-clip-text font-heading text-[48px] leading-none font-bold tracking-tight text-transparent tabular-nums md:text-[68px]">
              <CountUp value={s.value} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
