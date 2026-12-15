import { getTranslations } from 'next-intl/server';
import { container, sectionTitle, sectionY, type SectionProps } from './types';

export async function Process({ tenant }: SectionProps) {
  const { config } = tenant;
  const locale = config.defaultLocale;
  const t = await getTranslations({ locale, namespace: 'home' });
  const tSections = await getTranslations({ locale, namespace: 'sections' });
  const steps = t.raw(`processSteps.${config.booking.mode}`) as { title: string; body: string }[];

  return (
    <section id="process" className="scroll-mt-16 bg-primary text-primary-fg">
      <div className={`${container} ${sectionY}`}>
        <h2 className={sectionTitle}>{tSections('process')}</h2>
        <ol className="mt-12 grid gap-10 sm:grid-cols-2 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none lg:gap-8">
          {steps.map((step, i) => (
            <li
              key={step.title}
              className="reveal relative lg:not-last:after:absolute lg:not-last:after:top-6 lg:not-last:after:right-4 lg:not-last:after:left-16 lg:not-last:after:border-t-2 lg:not-last:after:border-dashed lg:not-last:after:border-primary-fg/40"
            >
              <span
                aria-hidden="true"
                className="relative z-10 flex size-12 items-center justify-center rounded-full bg-bg font-heading text-lg font-bold text-primary shadow-sm"
              >
                {i + 1}
              </span>
              <h3 className="mt-4 text-[21px] leading-snug font-semibold">{step.title}</h3>
              <p className="mt-2 leading-relaxed">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
