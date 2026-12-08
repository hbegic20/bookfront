import { getTranslations } from 'next-intl/server';
import { LogoMark } from '@/components/brand/logo-mark';
import { openingHoursGroups, type WorkingHoursRow } from '@/lib/tenant/opening-hours';
import type { SectionId, TenantConfig } from '@/lib/tenant/schema';

const LINKABLE: SectionId[] = ['process', 'services', 'priceList', 'gallery', 'team', 'reviews', 'contact'];

const headingClass = 'mb-4 text-[13px] font-semibold uppercase tracking-[0.08em] text-bg';
const linkClass =
  'underline-offset-4 hover:text-bg hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bg';

export async function SiteFooter({
  config,
  basePath,
  hours,
  year,
}: {
  config: TenantConfig;
  basePath: string;
  hours: WorkingHoursRow[];
  year: number;
}) {
  const locale = config.defaultLocale;
  const t = await getTranslations({ locale, namespace: 'footer' });
  const tSections = await getTranslations({ locale, namespace: 'sections' });
  const tDays = await getTranslations({ locale, namespace: 'weekdays' });
  const tNav = await getTranslations({ locale, namespace: 'nav' });

  const { name, contact, social, content } = config;
  const home = basePath || '/';
  const links = config.sections.filter((s) => LINKABLE.includes(s));
  const day = (d: number) => tDays(String(d) as '0');
  const groups = openingHoursGroups(hours);

  const messaging = contact.viber && contact.whatsapp ? t('viberAndWhatsapp') : contact.viber ? 'Viber' : contact.whatsapp ? 'WhatsApp' : '';
  const address = [contact.address, contact.city].filter(Boolean).join(', ');
  const mapHref =
    contact.mapUrl || (address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}` : '');
  const socials = (
    [
      ['Facebook', social.facebook, FacebookIcon],
      ['Instagram', social.instagram, InstagramIcon],
    ] as const
  ).filter(([, url]) => url);

  return (
    <footer aria-label={t('label')} className="bg-ink text-on-ink">
      <div className="mx-auto max-w-[1200px] px-6 pt-14 pb-8 md:pt-20">
        <div className="grid gap-10 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
          <div className="flex flex-col gap-4">
            <a href={home} className="inline-flex items-center gap-3 self-start text-bg">
              <LogoMark config={config} tone="onInk" />
              <span className="font-heading text-lg font-bold">{name}</span>
            </a>
            {content.subheadline ? <p className="text-sm leading-relaxed">{content.subheadline}</p> : null}
            {socials.length > 0 ? (
              <ul className="flex gap-2">
                {socials.map(([network, url, Icon]) => (
                  <li key={network}>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t('followOn', { name, network })}
                      className="inline-flex size-11 items-center justify-center rounded-brand border border-on-ink/40 text-bg hover:bg-bg/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bg"
                    >
                      <Icon />
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <div>
            <h2 className={headingClass}>{t('contact')}</h2>
            <address className="flex flex-col gap-2 text-sm not-italic">
              {address ? <span>{address}</span> : null}
              {contact.phone ? (
                <a href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`} className={`${linkClass} font-semibold text-bg`}>
                  {contact.phone}
                </a>
              ) : null}
              {contact.phone && messaging ? <span>{t('sameNumber', { apps: messaging })}</span> : null}
              {contact.email ? (
                <a href={`mailto:${contact.email}`} className={linkClass}>
                  {contact.email}
                </a>
              ) : null}
              {mapHref ? (
                <a href={mapHref} target="_blank" rel="noopener noreferrer" className={`${linkClass} underline`}>
                  {t('map')}
                </a>
              ) : null}
            </address>
          </div>

          <div>
            <h2 className={headingClass}>{t('hours')}</h2>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              {groups.map((g) => (
                <div key={g.from} className="contents">
                  <dt>{g.from === g.to ? day(g.from) : `${day(g.from)}–${day(g.to)}`}</dt>
                  <dd className="text-bg">
                    {g.ranges.length === 0 ? t('closed') : g.ranges.map((r) => `${r.opens}–${r.closes}`).join(', ')}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <nav aria-labelledby="footer-quick-links">
            <h2 id="footer-quick-links" className={headingClass}>
              {t('quickLinks')}
            </h2>
            <ul className="mb-5 flex flex-col gap-2 text-sm">
              {links.map((s) => (
                <li key={s}>
                  <a href={`${home}#${s}`} className={linkClass}>
                    {tSections(s)}
                  </a>
                </li>
              ))}
            </ul>
            <a
              href={`${basePath}/book`}
              className="inline-flex min-h-11 items-center justify-center rounded-brand bg-bg px-5 font-semibold text-primary hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bg"
            >
              {config.booking.mode === 'time_slots' ? tNav('bookSlot') : tNav('book')}
            </a>
          </nav>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-on-ink/20 pt-6 text-[13px]">
          <p>{t('rights', { year, name })}</p>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            <li>
              <a href={`${basePath}/privacy`} className={linkClass}>
                {t('privacy')}
              </a>
            </li>
            <li>
              <a href={`${basePath}/terms`} className={linkClass}>
                {t('terms')}
              </a>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}

function FacebookIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.8 1.4-3.8 3.9v2.3H8v3h2.5V21h3Z" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.3" cy="6.7" r="0.6" fill="currentColor" stroke="none" />
    </svg>
  );
}
