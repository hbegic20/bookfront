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
    <section id="process" className="scroll-mt-16 overflow-hidden bg-surface">
      <div className={`${container} ${sectionY}`}>
        <SectionHeader title={tSections('process')} />
        <div aria-hidden="true" className="relative mt-14 hidden h-0.5 rounded-full bg-border lg:block">
          <div className="draw-x absolute inset-0 rounded-full bg-primary" />
        </div>
        <ol className="mt-8 grid gap-3 sm:mt-10 sm:grid-cols-2 sm:gap-5 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none lg:mt-8">
          {steps.map((step, i) => (
            <li
              key={step.title}
              className="reveal relative flex gap-4 rounded-brand border border-border bg-bg p-4 transition duration-300 hover:border-primary/40 hover:shadow-[0_24px_48px_-24px_color-mix(in_oklab,var(--color-primary)_45%,transparent)] sm:block sm:p-6 motion-safe:hover:-translate-y-1"
            >
              <span
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary font-heading text-base font-bold text-primary-fg sm:size-12 sm:text-lg"
              >
                {i + 1}
              </span>
              <div>
                <h3 className="text-[18px] leading-snug font-semibold text-fg sm:mt-6 sm:text-[21px]">{step.title}</h3>
                <p className="mt-1 text-[15px] leading-relaxed text-muted sm:mt-2 sm:text-base">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
