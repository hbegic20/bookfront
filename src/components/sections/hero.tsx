import { ArrowRight, Clock, MapPin, Phone, Sparkle } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { ButtonLink } from '@/components/ui/button-link';
import { publicStorageUrl } from '@/lib/supabase/storage-url';
import { bookLabelKey, splitHeadline, telHref } from '@/lib/tenant/display';
import { getGalleryItems, getServices, getWorkingHours, type GalleryPhotoItem, type Tenant } from '@/lib/tenant/get-tenant';
import { openingHoursGroups } from '@/lib/tenant/opening-hours';
import { HeroStage } from './hero-stage';
import { container, type SectionProps } from './types';

const factClass = 'inline-flex min-h-11 items-center gap-2';
const WORD_DELAY_MS = 70;
const FIRST_WORD_MS = 150;

export async function Hero({ tenant, basePath }: SectionProps) {
  const { config } = tenant;
  const locale = config.defaultLocale;
  const [t, pairs, services] = await Promise.all([
    getTranslations({ locale, namespace: 'home' }),
    config.features.gallery ? getGalleryItems(tenant.id) : ([] as GalleryPhotoItem[]),
    getServices(tenant.id),
  ]);
  const photo = pairs.find((p) => p.before) ?? pairs[0];
  const stat = config.content.stats[0];
  const n = photo ? pairs.indexOf(photo) + 1 : 0;

  return (
    <section className="relative isolate flex flex-col lg:min-h-[calc(100svh-4rem)] overflow-hidden bg-ink text-bg">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(color-mix(in_oklab,var(--color-bg)_7%,transparent)_1px,transparent_1px),linear-gradient(90deg,color-mix(in_oklab,var(--color-bg)_7%,transparent)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_70%_60%_at_30%_40%,black,transparent)] [background-size:56px_56px]"
      />
      <div aria-hidden="true" className="drift absolute -top-48 -left-40 -z-10 size-[640px] rounded-full bg-primary/40 blur-3xl" />
      <div
        aria-hidden="true"
        className="drift absolute -right-48 -bottom-64 -z-10 size-[560px] rounded-full bg-primary/25 blur-3xl [animation-delay:-6s]"
      />

      <div
        className={`${container} grid flex-1 items-center gap-7 pt-6 pb-10 sm:gap-14 sm:py-14 md:py-16 ${
          photo ? 'lg:grid-cols-[1.05fr_1fr] lg:gap-16' : 'justify-items-center text-center'
        }`}
      >
        <div className={photo ? 'max-lg:contents' : 'flex max-w-4xl flex-col items-center'}>
          <div>
            <HeroText tenant={tenant} basePath={basePath} centered={!photo} />
          </div>
          <HeroFacts tenant={tenant} centered={!photo} />
        </div>
        {photo ? (
          <HeroStage
            after={{
              src: publicStorageUrl('gallery', photo.after),
              alt: photo.before ? t('beforeAfterAlt', { label: t('after'), n }) : t('workAlt', { n }),
            }}
            before={
              photo.before
                ? { src: publicStorageUrl('gallery', photo.before), alt: t('beforeAfterAlt', { label: t('before'), n }) }
                : null
            }
            labels={{ before: t('before'), after: t('after'), compare: t('galleryCompare'), drag: t('heroDrag') }}
            badge={
              stat ? (
                <div className="bob absolute -bottom-6 -left-4 hidden rounded-brand bg-bg px-5 py-4 text-fg shadow-2xl ring-1 ring-border sm:-left-8 lg:block">
                  <p className="font-heading text-[34px] leading-none font-bold tracking-tight text-primary">{stat.value}</p>
                  <p className="mt-1 text-sm text-muted">{stat.label}</p>
                </div>
              ) : null
            }
          />
        ) : null}
      </div>

      {services.length > 0 ? <Ticker names={services.map((s) => s.name)} /> : null}
    </section>
  );
}

function Words({ text, offset }: { text: string; offset: number }) {
  const words = text.split(/\s+/).filter(Boolean);
  return words.map((word, i) => (
    <span key={`${word}-${i}`}>
      <span className="-mt-[0.18em] -mb-[0.12em] inline-block overflow-hidden pt-[0.18em] pb-[0.12em] align-bottom">
        <span className="hero-word inline-block" style={{ animationDelay: `${FIRST_WORD_MS + (offset + i) * WORD_DELAY_MS}ms` }}>
          {word}
        </span>
      </span>
      {i < words.length - 1 ? ' ' : null}
    </span>
  ));
}

async function HeroText({ tenant, basePath, centered }: SectionProps & { centered: boolean }) {
  const { config } = tenant;
  const locale = config.defaultLocale;
  const [t, tNav] = await Promise.all([
    getTranslations({ locale, namespace: 'home' }),
    getTranslations({ locale, namespace: 'nav' }),
  ]);
  const [lead, accent] = splitHeadline(config.content.headline || config.name);
  const leadCount = lead.split(/\s+/).filter(Boolean).length;
  const servicesAnchor = config.sections.find((s) => s === 'services' || s === 'priceList');

  return (
    <>
      {config.content.eyebrow ? (
        <p className="hero-in mb-4 inline-flex sm:mb-7 items-center gap-2.5 rounded-full bg-bg/10 py-1.5 pr-4 pl-3 text-[13px] font-semibold text-bg ring-1 ring-bg/20 backdrop-blur ring-inset">
          <span aria-hidden="true" className="relative flex size-2.5">
            <span className="absolute inset-0 rounded-full bg-primary motion-safe:animate-ping" />
            <span className="relative size-2.5 rounded-full bg-primary" />
          </span>
          {config.content.eyebrow}
        </p>
      ) : null}
      <h1
        className={`text-[38px] leading-[1.04] font-bold tracking-tight text-balance sm:text-[60px] sm:leading-[1.02] lg:text-[76px] ${
          centered ? 'xl:text-[96px]' : 'xl:text-[84px]'
        }`}
      >
        <Words text={lead} offset={0} />
        {lead ? ' ' : null}
        <span className="relative inline-block text-on-ink">
          <Words text={accent} offset={leadCount} />
          <svg
            aria-hidden="true"
            viewBox="0 0 200 12"
            preserveAspectRatio="none"
            className="pointer-events-none absolute -bottom-[0.12em] left-0 h-[0.2em] w-full overflow-visible"
          >
            <path
              d="M3 9 C 50 3, 120 1, 197 6"
              pathLength={1}
              fill="none"
              stroke="var(--color-primary)"
              strokeWidth={5}
              strokeLinecap="round"
              className="hero-stroke"
            />
          </svg>
        </span>
      </h1>
      {config.content.subheadline ? (
        <p
          className={`hero-in mt-3 max-w-[36rem] text-base leading-relaxed sm:mt-7 sm:text-lg text-pretty text-on-ink [animation-delay:500ms] md:text-xl ${
            centered ? 'mx-auto' : ''
          }`}
        >
          {config.content.subheadline}
        </p>
      ) : null}
      <div className={`hero-in mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 sm:mt-9 sm:gap-3 [animation-delay:620ms] ${centered ? 'justify-center' : ''}`}>
        <ButtonLink
          href={`${basePath}/book`}
          variant="white"
          className="group min-h-12 px-5 text-base shadow-[0_12px_40px_-8px_var(--color-primary)] sm:min-h-13 sm:px-7"
        >
          {tNav(bookLabelKey(config.booking.mode))}
          <ArrowRight aria-hidden="true" size={18} className="transition-transform max-[380px]:hidden motion-safe:group-hover:translate-x-1" />
        </ButtonLink>
        {servicesAnchor ? (
          <a
            href={`#${servicesAnchor}`}
            className="inline-flex min-h-11 items-center rounded-brand font-semibold text-bg underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bg sm:min-h-13 sm:border sm:border-bg sm:px-7 sm:text-base sm:no-underline sm:backdrop-blur sm:hover:bg-bg/10"
          >
            {t('viewServices')}
          </a>
        ) : null}
      </div>
    </>
  );
}

async function HeroFacts({ tenant, centered }: { tenant: Tenant; centered: boolean }) {
  const { contact, defaultLocale: locale } = tenant.config;
  const [tDays, tFooter, hours] = await Promise.all([
    getTranslations({ locale, namespace: 'weekdays' }),
    getTranslations({ locale, namespace: 'footer' }),
    getWorkingHours(tenant.id),
  ]);
  const day = (d: number) => tDays(String(d) as '0');
  const hoursText = openingHoursGroups(hours)
    .filter((g) => g.ranges.length > 0)
    .map((g) => `${g.from === g.to ? day(g.from) : `${day(g.from)}–${day(g.to)}`} ${g.ranges.map((r) => `${r.opens}–${r.closes}`).join(', ')}`)
    .join(' · ');

  if (!contact.city && !hoursText && !contact.phone) return null;

  return (
    <ul
      aria-label={tFooter('contact')}
      className={`hero-in flex flex-wrap gap-x-5 gap-y-0 text-[15px] text-on-ink [animation-delay:740ms] sm:gap-x-7 ${
        centered ? 'mt-8 justify-center sm:mt-12' : 'max-lg:order-last max-lg:-mt-4 lg:mt-12'
      }`}
    >
      {contact.city ? (
        <li className={factClass}>
          <MapPin aria-hidden="true" size={18} className="text-bg" />
          {contact.city}
        </li>
      ) : null}
      {hoursText ? (
        <li className={factClass}>
          <Clock aria-hidden="true" size={18} className="text-bg" />
          {hoursText}
        </li>
      ) : null}
      {contact.phone ? (
        <li>
          <a href={telHref(contact.phone)} className={`${factClass} font-semibold text-bg hover:underline`}>
            <Phone aria-hidden="true" size={18} />
            {contact.phone}
          </a>
        </li>
      ) : null}
    </ul>
  );
}

function Ticker({ names }: { names: string[] }) {
  const run = Array.from({ length: Math.max(2, Math.ceil(8 / names.length)) }, () => names).flat();

  return (
    <div aria-hidden="true" className="relative border-t border-bg/10 bg-ink/40 py-5 backdrop-blur [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
      <div className="marquee flex w-max">
        {[0, 1].map((copy) => (
          <div key={copy} className="flex shrink-0 items-center">
            {run.map((name, i) => (
              <span key={`${copy}-${i}`} className="flex items-center">
                <span
                  className={`px-6 font-heading text-2xl font-bold tracking-tight whitespace-nowrap [text-transform:var(--brand-heading-case)] md:text-[34px] ${
                    i % 2 ? 'text-transparent [-webkit-text-stroke:1px_var(--color-on-ink)]' : 'text-bg'
                  }`}
                >
                  {name}
                </span>
                <Sparkle size={20} className="shrink-0 fill-primary text-primary" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
