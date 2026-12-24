import { getTranslations } from 'next-intl/server';
import { SectionHeader } from './section-header';
import { container, sectionY, type SectionProps } from './types';

export async function Process({ tenant }: SectionProps) {
  const { config } = tenant;
  const locale = config.defaultLocale;
  const t = await getTranslations({ locale, namespace: 'home' });
  const tSections = await getTranslations({ locale, namespace: 'sections' });
  const steps = t.raw(`processSteps.${config.booking.mode}`) as { title: string; body: string }[];

  return (
    <section id="process" className="relative isolate scroll-mt-16 overflow-hidden bg-primary text-primary-fg">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(color-mix(in_oklab,var(--color-primary-fg)_18%,transparent)_1px,transparent_1px)] [mask-image:linear-gradient(to_bottom,black,transparent_85%)] [background-size:24px_24px]"
      />
      <div aria-hidden="true" className="drift absolute -right-40 -bottom-40 -z-10 size-[560px] rounded-full bg-ink/35 blur-3xl" />
      <div className={`${container} ${sectionY}`}>
        <SectionHeader title={tSections('process')} tone="primary" />
        <div aria-hidden="true" className="relative mt-14 hidden h-0.5 rounded-full bg-primary-fg/20 lg:block">
          <div className="draw-x absolute inset-0 rounded-full bg-primary-fg" />
        </div>
        <ol className="mt-8 grid gap-3 sm:mt-10 sm:grid-cols-2 sm:gap-5 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none lg:mt-8">
          {steps.map((step, i) => (
            <li
              key={step.title}
              className="reveal group relative flex gap-4 overflow-hidden rounded-brand bg-primary-fg/10 p-4 ring-1 ring-primary-fg/15 ring-inset backdrop-blur-sm transition duration-300 hover:bg-primary-fg/15 sm:block sm:p-6 motion-safe:hover:-translate-y-1"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-6 -right-1 hidden font-heading text-[120px] leading-none font-bold text-primary-fg/10 transition duration-500 group-hover:text-primary-fg/20 sm:block"
              >
                {String(i + 1).padStart(2, '0')}
              </span>
              <span
                aria-hidden="true"
                className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-bg font-heading text-base sm:size-12 sm:text-lg font-bold text-primary shadow-lg"
              >
                {i + 1}
              </span>
              <div className="relative">
                <h3 className="text-[18px] leading-snug font-semibold sm:mt-6 sm:text-[21px]">{step.title}</h3>
                <p className="mt-1 text-[15px] leading-relaxed text-primary-fg sm:mt-2 sm:text-base">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
