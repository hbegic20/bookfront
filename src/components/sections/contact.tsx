import { Clock, MapPin, Navigation, Phone } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { OpeningHoursList } from '@/components/layout/opening-hours-list';
import { ButtonLink } from '@/components/ui/button-link';
import { fullAddress, mapHref, telHref } from '@/lib/tenant/display';
import { getWorkingHours } from '@/lib/tenant/get-tenant';
import { SectionHeader } from './section-header';
import { container, sectionY, type SectionProps } from './types';

const term = 'text-[13px] font-semibold tracking-[0.08em] text-muted uppercase';
const card =
  'reveal group flex gap-5 rounded-brand border border-border bg-bg p-6 transition duration-300 hover:border-primary/40 hover:shadow-xl';
const iconBox =
  'flex size-12 shrink-0 items-center justify-center rounded-brand bg-gradient-to-br from-primary to-ink text-primary-fg shadow-lg transition-transform duration-300 motion-safe:group-hover:-rotate-6 motion-safe:group-hover:scale-110';

export async function Contact({ tenant }: SectionProps) {
  const { contact, defaultLocale: locale } = tenant.config;
  const [t, tSections, tFooter, hours] = await Promise.all([
    getTranslations({ locale, namespace: 'home' }),
    getTranslations({ locale, namespace: 'sections' }),
    getTranslations({ locale, namespace: 'footer' }),
    getWorkingHours(tenant.id),
  ]);
  const address = fullAddress(contact);
  const map = mapHref(contact);
  const messaging =
    contact.viber && contact.whatsapp ? tFooter('viberAndWhatsapp') : contact.viber ? 'Viber' : contact.whatsapp ? 'WhatsApp' : '';

  return (
    <section id="contact" className="scroll-mt-16 bg-surface">
      <div className={`${container} ${sectionY}`}>
        <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
          <div>
            <SectionHeader title={tSections('contact')} />
            {contact.phone ? (
              <div className="reveal mt-10">
                <h3 className={term}>{t('contactPhone')}</h3>
                <a
                  href={telHref(contact.phone)}
                  className="group mt-2 inline-flex min-h-11 items-center gap-3 font-heading text-[34px] leading-tight font-bold tracking-tight break-all text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary md:text-[48px]"
                >
                  <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_3px] bg-left-bottom bg-no-repeat pb-1 transition-[background-size] duration-500 group-hover:bg-[length:100%_3px]">
                    {contact.phone}
                  </span>
                </a>
                {messaging ? <p className="mt-1 text-muted">{tFooter('sameNumber', { apps: messaging })}</p> : null}
              </div>
            ) : null}
            <div className="reveal mt-8 flex flex-wrap gap-3">
              {contact.phone ? (
                <ButtonLink href={telHref(contact.phone)} className="min-h-12 px-6 text-base">
                  <Phone aria-hidden="true" size={18} />
                  {t('call', { phone: contact.phone })}
                </ButtonLink>
              ) : null}
              {map ? (
                <ButtonLink href={map} target="_blank" rel="noopener noreferrer" variant="secondary" className="min-h-12 px-6 text-base">
                  <Navigation aria-hidden="true" size={18} />
                  {t('map')}
                </ButtonLink>
              ) : null}
            </div>
          </div>
          <div className="flex flex-col gap-5 lg:pt-6">
            {address ? (
              <div className={card}>
                <span aria-hidden="true" className={iconBox}>
                  <MapPin size={22} />
                </span>
                <div>
                  <h3 className={term}>{t('contactAddress')}</h3>
                  <p className="mt-1.5 text-lg font-semibold normal-case">{address}</p>
                </div>
              </div>
            ) : null}
            <div className={card}>
              <span aria-hidden="true" className={iconBox}>
                <Clock size={22} />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className={term}>{t('contactHours')}</h3>
                <OpeningHoursList hours={hours} locale={locale} className="mt-2" valueClassName="font-semibold" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
