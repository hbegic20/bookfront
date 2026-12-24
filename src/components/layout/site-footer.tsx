import { getTranslations } from 'next-intl/server';
import { LogoMark } from '@/components/brand/logo-mark';
import { FacebookIcon, InstagramIcon } from '@/components/brand/social-icons';
import { OpeningHoursList } from '@/components/layout/opening-hours-list';
import type { WorkingHoursRow } from '@/lib/tenant/opening-hours';
import { bookLabelKey, fullAddress, linkableSections, mapHref, telHref } from '@/lib/tenant/display';
import type { SectionId, TenantConfig } from '@/lib/tenant/schema';

const headingClass = 'mb-4 text-[13px] font-semibold uppercase tracking-[0.08em] text-bg';
const linkClass =
  'inline-flex min-h-11 items-center self-start underline-offset-4 hover:text-bg hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bg';

export async function SiteFooter({
  config,
  basePath,
  sections,
  hours,
  year,
}: {
  config: TenantConfig;
  basePath: string;
  sections: SectionId[];
  hours: WorkingHoursRow[];
  year: number;
}) {
  const locale = config.defaultLocale;
  const t = await getTranslations({ locale, namespace: 'footer' });
  const tSections = await getTranslations({ locale, namespace: 'sections' });
  const tNav = await getTranslations({ locale, namespace: 'nav' });

  const { name, contact, social, content } = config;
  const home = basePath || '/';
  const links = linkableSections(sections);

  const messaging = contact.viber && contact.whatsapp ? t('viberAndWhatsapp') : contact.viber ? 'Viber' : contact.whatsapp ? 'WhatsApp' : '';
  const address = fullAddress(contact);
  const map = mapHref(contact);
  const socials = (
    [
      ['Facebook', social.facebook, FacebookIcon],
      ['Instagram', social.instagram, InstagramIcon],
    ] as const
  ).filter(([, url]) => url);

  return (
    <footer aria-label={t('label')} className="bg-ink text-on-ink">
      <div className="mx-auto max-w-[1200px] px-6 pt-14 pb-24 md:pt-20">
        <div className="grid gap-10 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
          <div className="flex flex-col gap-4">
            <a href={home} className="inline-flex min-h-11 items-center gap-3 self-start text-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bg">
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
            <address className="flex flex-col text-sm not-italic">
              {address ? <span className="py-1">{address}</span> : null}
              {contact.phone ? (
                <a href={telHref(contact.phone)} className={`${linkClass} font-semibold text-bg`}>
                  {contact.phone}
                </a>
              ) : null}
              {contact.phone && messaging ? <span className="pb-1">{t('sameNumber', { apps: messaging })}</span> : null}
              {contact.email ? (
                <a href={`mailto:${contact.email}`} className={linkClass}>
                  {contact.email}
                </a>
              ) : null}
              {map ? (
                <a href={map} target="_blank" rel="noopener noreferrer" className={`${linkClass} underline`}>
                  {t('map')}
                </a>
              ) : null}
            </address>
          </div>

          <div>
            <h2 className={headingClass}>{t('hours')}</h2>
            <OpeningHoursList hours={hours} locale={locale} className="text-sm" valueClassName="text-bg" />
          </div>

          <nav aria-labelledby="footer-quick-links">
            <h2 id="footer-quick-links" className={headingClass}>
              {t('quickLinks')}
            </h2>
            <ul className="mb-5 flex flex-col text-sm">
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
              {tNav(bookLabelKey(config.booking.mode))}
            </a>
          </nav>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-on-ink/20 pt-6 text-[13px]">
          <p>{t('rights', { year, name })}</p>
          <ul className="flex flex-wrap gap-x-6">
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
