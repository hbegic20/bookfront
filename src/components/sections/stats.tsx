import { getTranslations } from 'next-intl/server';
import { CountUp } from './count-up';
import { container, type SectionProps } from './types';

export async function Stats({ tenant }: SectionProps) {
  const { stats } = tenant.config.content;
  const tSections = await getTranslations({ locale: tenant.config.defaultLocale, namespace: 'sections' });
  if (stats.length === 0) return null;

  return (
    <section aria-labelledby="stats-title" className="relative isolate bg-surface py-4 md:py-5">
      <h2 id="stats-title" className="sr-only">
        {tSections('stats')}
      </h2>
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(color-mix(in_oklab,var(--color-primary)_14%,transparent)_1px,transparent_1px)] [mask-image:linear-gradient(90deg,transparent,black_20%,black_80%,transparent)] [background-size:22px_22px]"
      />
      <div className={container}>
        <dl
          style={{ gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))` }}
          className="reveal relative grid overflow-hidden rounded-brand border border-border bg-bg shadow-[0_24px_48px_-28px_color-mix(in_oklab,var(--color-primary)_55%,transparent)]"
        >
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-ink via-primary to-ink" />
          {stats.map((s) => (
            <div
              key={s.label}
              className="flex min-w-0 flex-col-reverse items-center justify-end gap-1 px-2 py-3.5 text-center md:min-h-[86px] md:justify-center md:gap-1.5 md:px-6 md:py-4 [&+&]:border-l [&+&]:border-border"
            >
              <dt className="text-[12px] leading-snug font-medium text-muted md:text-[13px] md:tracking-[0.08em] md:uppercase">{s.label}</dt>
              <dd className="bg-gradient-to-br from-ink to-primary bg-clip-text font-heading text-[clamp(1.375rem,6vw,1.75rem)] leading-none font-bold tracking-tight whitespace-nowrap text-transparent tabular-nums md:text-[clamp(2rem,3.2vw,2.625rem)]">
                <CountUp value={s.value} suffixClassName="text-primary" />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
