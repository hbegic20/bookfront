import { ArrowUpRight, Quote } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { monogram } from '@/lib/pwa/manifest';
import { SectionHeader } from './section-header';
import { SpotlightList } from './spotlight';
import { container, sectionY, type SectionProps } from './types';

export async function Reviews({ tenant }: SectionProps) {
  const { reviews, reviewsUrl } = tenant.config.content;
  const locale = tenant.config.defaultLocale;
  const [t, tSections] = await Promise.all([
    getTranslations({ locale, namespace: 'home' }),
    getTranslations({ locale, namespace: 'sections' }),
  ]);
  if (reviews.length === 0) return null;
  const featured = reviews.length >= 3;

  return (
    <section id="reviews" className="relative isolate scroll-mt-16 overflow-hidden bg-surface">
      <div aria-hidden="true" className="drift absolute -top-40 -left-40 -z-10 size-[480px] rounded-full bg-primary/10 blur-3xl" />
      <div className={`${container} ${sectionY}`}>
        <SectionHeader
          title={tSections('reviews')}
          intro={t('reviewsIntro')}
          aside={
            reviewsUrl ? (
              <a
                href={reviewsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {t('reviewsAll')}
                <ArrowUpRight
                  aria-hidden="true"
                  size={18}
                  className="transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"
                />
              </a>
            ) : null
          }
        />
        <SpotlightList
          className={`mt-12 grid gap-5 ${featured ? 'md:grid-cols-2 lg:grid-cols-3' : '[grid-template-columns:repeat(auto-fit,minmax(280px,1fr))]'}`}
        >
          {reviews.map((r, i) => {
            const big = featured && i === 0;
            return (
              <li
                key={`${r.author}-${r.quote.slice(0, 24)}`}
                className={`reveal ${big ? 'md:col-span-2 lg:row-span-2' : ''}`}
              >
                <figure
                  className={`spotlight group relative flex h-full flex-col overflow-hidden rounded-brand p-7 transition duration-300 motion-safe:hover:-translate-y-1 ${
                    big ? 'bg-ink text-bg shadow-2xl md:p-10' : 'border border-border bg-bg hover:border-primary/40 hover:shadow-xl'
                  }`}
                >
                  <Quote
                    aria-hidden="true"
                    className={`pointer-events-none absolute -top-3 -right-3 rotate-180 transition-transform duration-500 motion-safe:group-hover:rotate-[170deg] ${
                      big ? 'size-40 text-bg/10' : 'size-24 text-primary/10'
                    }`}
                  />
                  <Quote aria-hidden="true" size={28} className={`relative ${big ? 'text-on-ink' : 'text-primary'}`} />
                  <blockquote
                    className={`relative mt-5 flex-1 leading-relaxed text-pretty ${big ? 'font-heading text-2xl leading-snug font-semibold md:text-[32px]' : 'text-lg'}`}
                  >
                    {r.quote}
                  </blockquote>
                  <figcaption className={`relative mt-8 flex items-center gap-3 border-t pt-5 ${big ? 'border-bg/15' : 'border-border'}`}>
                    <span
                      aria-hidden="true"
                      className={`flex size-11 shrink-0 items-center justify-center rounded-full font-heading text-sm font-bold ${
                        big ? 'bg-bg text-ink' : 'bg-primary text-primary-fg'
                      }`}
                    >
                      {monogram(r.author)}
                    </span>
                    <span>
                      <span className="block font-semibold">{r.author}</span>
                      {r.detail ? <span className={`block text-sm ${big ? 'text-on-ink' : 'text-muted'}`}>{r.detail}</span> : null}
                    </span>
                  </figcaption>
                </figure>
              </li>
            );
          })}
        </SpotlightList>
      </div>
    </section>
  );
}
