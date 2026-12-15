import Image from 'next/image';
import { Clock, MapPin, Phone } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { ButtonLink } from '@/components/ui/button-link';
import { publicStorageUrl } from '@/lib/supabase/storage-url';
import { bookLabelKey, splitHeadline, telHref } from '@/lib/tenant/display';
import { getGalleryItems, getWorkingHours, type Tenant } from '@/lib/tenant/get-tenant';
import { openingHoursGroups } from '@/lib/tenant/opening-hours';
import { container, type SectionProps } from './types';

const factClass = 'inline-flex min-h-11 items-center gap-2';

export async function Hero({ tenant, basePath }: SectionProps) {
  const { config } = tenant;
  const locale = config.defaultLocale;
  const [t, pairs] = await Promise.all([
    getTranslations({ locale, namespace: 'home' }),
    config.features.gallery ? getGalleryItems(tenant.id) : [],
  ]);
  const photo = pairs[0];

  if (!photo) {
    return (
      <section className="relative overflow-hidden border-b border-border bg-surface">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(color-mix(in_oklab,var(--color-primary)_22%,transparent)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)] [background-size:22px_22px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-48 left-1/2 size-[640px] -translate-x-1/2 rounded-full bg-primary/15 blur-3xl"
        />
        <div className={`${container} relative flex flex-col items-center py-20 text-center md:py-32`}>
          <HeroText tenant={tenant} basePath={basePath} centered />
          <HeroFacts tenant={tenant} />
        </div>
      </section>
    );
  }

  return (
    <section className={`${container} grid items-center gap-10 py-12 md:grid-cols-[1.1fr_1fr] md:gap-14 md:py-20`}>
      <div>
        <HeroText tenant={tenant} basePath={basePath} />
      </div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-brand bg-ink md:aspect-[5/6]">
        <Image
          src={publicStorageUrl('gallery', photo.after)}
          alt={photo.before ? t('beforeAfterAlt', { label: t('after'), n: 1 }) : t('workAlt', { n: 1 })}
          fill
          priority
          sizes="(min-width: 768px) 45vw, 100vw"
          className="object-cover"
        />
      </div>
    </section>
  );
}

async function HeroText({ tenant, basePath, centered = false }: SectionProps & { centered?: boolean }) {
  const { config } = tenant;
  const locale = config.defaultLocale;
  const [t, tNav] = await Promise.all([
    getTranslations({ locale, namespace: 'home' }),
    getTranslations({ locale, namespace: 'nav' }),
  ]);
  const [lead, accent] = splitHeadline(config.content.headline || config.name);
  const servicesAnchor = config.sections.find((s) => s === 'services' || s === 'priceList');

  return (
    <>
      {config.content.eyebrow ? (
        <p className="mb-5 inline-flex rounded-full bg-primary px-3 py-1 text-[13px] font-semibold text-primary-fg">
          {config.content.eyebrow}
        </p>
      ) : null}
      <h1
        className={`font-bold tracking-tight text-balance ${
          centered ? 'max-w-4xl text-[44px] leading-[1.02] md:text-[72px]' : 'text-[40px] leading-[1.05] md:text-[60px]'
        }`}
      >
        {lead}
        <span className="text-primary">{accent}</span>
      </h1>
      {config.content.subheadline ? (
        <p className={`mt-5 max-w-[34rem] text-lg leading-relaxed text-pretty text-muted ${centered ? 'mx-auto md:text-xl' : ''}`}>
          {config.content.subheadline}
        </p>
      ) : null}
      <div className={`mt-8 flex flex-wrap gap-3 ${centered ? 'justify-center' : ''}`}>
        <ButtonLink href={`${basePath}/book`} className={centered ? 'min-h-12 px-6 text-base' : ''}>
          {tNav(bookLabelKey(config.booking.mode))}
        </ButtonLink>
        {servicesAnchor ? (
          <ButtonLink href={`#${servicesAnchor}`} variant="secondary" className={centered ? 'min-h-12 px-6 text-base' : ''}>
            {t('viewServices')}
          </ButtonLink>
        ) : null}
      </div>
    </>
  );
}

async function HeroFacts({ tenant }: { tenant: Tenant }) {
  const { contact, defaultLocale: locale } = tenant.config;
  const [tDays, tFooter, hours] = await Promise.all([
    getTranslations({ locale, namespace: 'weekdays' }),
    getTranslations({ locale, namespace: 'footer' }),
    getWorkingHours(tenant.id),
  ]);
  const day = (d: number) => tDays(String(d) as '0');
  const open = openingHoursGroups(hours).find((g) => g.ranges.length > 0);
  const hoursText = open
    ? `${open.from === open.to ? day(open.from) : `${day(open.from)}–${day(open.to)}`} ${open.ranges
        .map((r) => `${r.opens}–${r.closes}`)
        .join(', ')}`
    : '';

  if (!contact.city && !hoursText && !contact.phone) return null;

  return (
    <ul aria-label={tFooter('contact')} className="mt-12 flex flex-wrap justify-center gap-x-8 gap-y-1 text-[15px] text-muted">
      {contact.city ? (
        <li className={factClass}>
          <MapPin aria-hidden="true" size={18} className="text-primary" />
          {contact.city}
        </li>
      ) : null}
      {hoursText ? (
        <li className={factClass}>
          <Clock aria-hidden="true" size={18} className="text-primary" />
          {hoursText}
        </li>
      ) : null}
      {contact.phone ? (
        <li>
          <a href={telHref(contact.phone)} className={`${factClass} font-semibold text-fg hover:text-primary`}>
            <Phone aria-hidden="true" size={18} className="text-primary" />
            {contact.phone}
          </a>
        </li>
      ) : null}
    </ul>
  );
}
