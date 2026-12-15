import { Quote } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { container, sectionTitle, sectionY, type SectionProps } from './types';

export async function Reviews({ tenant }: SectionProps) {
  const { reviews, reviewsUrl } = tenant.config.content;
  const locale = tenant.config.defaultLocale;
  const [t, tSections] = await Promise.all([
    getTranslations({ locale, namespace: 'home' }),
    getTranslations({ locale, namespace: 'sections' }),
  ]);
  if (reviews.length === 0) return null;

  return (
    <section id="reviews" className="scroll-mt-16 bg-surface">
      <div className={`${container} ${sectionY}`}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className={sectionTitle}>{tSections('reviews')}</h2>
            <p className="mt-3 text-lg text-muted">{t('reviewsIntro')}</p>
          </div>
          {reviewsUrl ? (
            <a
              href={reviewsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center font-semibold text-primary underline-offset-4 hover:underline"
            >
              {t('reviewsAll')}
            </a>
          ) : null}
        </div>
        <ul className="mt-10 grid gap-5 [grid-template-columns:repeat(auto-fit,minmax(280px,1fr))]">
          {reviews.map((r) => (
            <li key={`${r.author}-${r.quote.slice(0, 24)}`} className="reveal">
              <figure className="flex h-full flex-col rounded-brand border border-border bg-bg p-7">
                <Quote aria-hidden="true" size={28} className="text-primary" />
                <blockquote className="mt-4 flex-1 text-lg leading-relaxed">{r.quote}</blockquote>
                <figcaption className="mt-6 border-t border-border pt-4">
                  <span className="block font-semibold">{r.author}</span>
                  {r.detail ? <span className="block text-sm text-muted">{r.detail}</span> : null}
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
