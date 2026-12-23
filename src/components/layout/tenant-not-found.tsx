import { ArrowLeft } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { LogoMark } from '@/components/brand/logo-mark';
import { container } from '@/components/sections/types';
import { ButtonLink } from '@/components/ui/button-link';
import { bookLabelKey, linkableSections } from '@/lib/tenant/display';
import type { SectionId, TenantConfig } from '@/lib/tenant/schema';

const DIGITS = ['4', '0', '4'];

export async function TenantNotFound({
  config,
  basePath,
  sections,
}: {
  config: TenantConfig;
  basePath: string;
  sections: SectionId[];
}) {
  const locale = config.defaultLocale;
  const [t, tNav, tSections] = await Promise.all([
    getTranslations({ locale, namespace: 'notFound' }),
    getTranslations({ locale, namespace: 'nav' }),
    getTranslations({ locale, namespace: 'sections' }),
  ]);
  const home = basePath || '/';
  const links = linkableSections(sections);

  return (
    <main className="relative isolate overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="drift absolute -top-32 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />
        <div className="drift absolute -bottom-40 -left-24 size-[28rem] rounded-full bg-ink/10 blur-3xl [animation-delay:-7s]" />
      </div>

      <div className={`${container} flex min-h-[80dvh] flex-col py-6`}>
        <a href={home} className="flex min-h-11 items-center gap-3 self-start font-heading text-lg font-bold text-fg">
          <LogoMark config={config} size={36} />
          <span>{config.name}</span>
        </a>

        <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
          <p
            aria-hidden="true"
            className="bob flex font-heading text-[clamp(7rem,30vw,15rem)] leading-none font-black tracking-tight text-primary"
          >
            {DIGITS.map((d, i) => (
              <span key={i} className="inline-block overflow-hidden pt-[0.05em]">
                <span className="hero-word inline-block" style={{ animationDelay: `${i * 120}ms` }}>
                  {d}
                </span>
              </span>
            ))}
          </p>

          <span aria-hidden="true" className="hero-in mt-2 mb-8 block h-1 w-16 rounded-full bg-primary [animation-delay:400ms]" />

          <div className="hero-in max-w-lg [animation-delay:450ms]">
            <h1 className="mb-3 font-heading text-3xl font-bold md:text-4xl">{t('title')}</h1>
            <p className="text-lg text-muted">{t('body')}</p>
          </div>

          <div className="hero-in mt-8 flex flex-wrap justify-center gap-3 [animation-delay:550ms]">
            <ButtonLink href={`${basePath}/book`}>{tNav(bookLabelKey(config.booking.mode))}</ButtonLink>
            <ButtonLink href={home} variant="secondary">
              <ArrowLeft aria-hidden="true" size={18} />
              {t('home')}
            </ButtonLink>
          </div>

          {links.length > 0 ? (
            <nav aria-label={t('jumpTo')} className="hero-in mt-12 [animation-delay:650ms]">
              <p className="mb-3 text-sm font-semibold tracking-wide text-muted uppercase">{t('jumpTo')}</p>
              <ul className="flex flex-wrap justify-center gap-2">
                {links.map((s) => (
                  <li key={s}>
                    <a
                      href={`${home}#${s}`}
                      className="inline-flex min-h-11 items-center rounded-full border border-border bg-bg/70 px-4 text-[15px] text-fg hover:border-primary hover:text-primary"
                    >
                      {tSections(s)}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
        </div>
      </div>
    </main>
  );
}
