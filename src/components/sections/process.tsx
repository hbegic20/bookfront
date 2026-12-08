import { getTranslations } from 'next-intl/server';
import { container, sectionTitle, sectionY, type SectionProps } from './types';

const circles = ['bg-bg text-primary', 'bg-surface text-fg', 'bg-ink text-bg'];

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
        <ol className="mt-10 grid gap-8 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
          {steps.map((step, i) => (
            <li key={step.title}>
              <span
                aria-hidden="true"
                className={`flex size-12 items-center justify-center rounded-full font-heading text-lg font-bold ${circles[i % circles.length]}`}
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
