import { Clock, MapPin, Phone } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { OpeningHoursList } from '@/components/layout/opening-hours-list';
import { ButtonLink } from '@/components/ui/button-link';
import { fullAddress, mapHref, telHref } from '@/lib/tenant/display';
import { getWorkingHours } from '@/lib/tenant/get-tenant';
import { container, sectionTitle, sectionY, type SectionProps } from './types';

const term = 'text-[13px] font-semibold tracking-[0.08em] text-muted uppercase';
const card = 'reveal flex gap-4 rounded-brand bg-surface p-6';
const iconBox = 'flex size-11 shrink-0 items-center justify-center rounded-brand bg-primary text-primary-fg';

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
    <section id="contact" className={`${container} ${sectionY} scroll-mt-16`}>
      <h2 className={sectionTitle}>{tSections('contact')}</h2>
      <div className="mt-10 grid gap-5 [grid-template-columns:repeat(auto-fit,minmax(260px,1fr))]">
        {address ? (
          <div className={card}>
            <span aria-hidden="true" className={iconBox}>
              <MapPin size={20} />
            </span>
            <div>
              <h3 className={term}>{t('contactAddress')}</h3>
              <p className="mt-1.5 text-lg font-semibold normal-case">{address}</p>
            </div>
          </div>
        ) : null}
        {contact.phone ? (
          <div className={card}>
            <span aria-hidden="true" className={iconBox}>
              <Phone size={20} />
            </span>
            <div>
              <h3 className={term}>{t('contactPhone')}</h3>
              <a href={telHref(contact.phone)} className="mt-1.5 inline-block text-lg font-semibold text-primary hover:underline">
                {contact.phone}
              </a>
              {messaging ? <p className="text-sm text-muted">{tFooter('sameNumber', { apps: messaging })}</p> : null}
            </div>
          </div>
        ) : null}
        <div className={card}>
          <span aria-hidden="true" className={iconBox}>
            <Clock size={20} />
          </span>
          <div>
            <h3 className={term}>{t('contactHours')}</h3>
            <OpeningHoursList hours={hours} locale={locale} className="mt-1.5" valueClassName="font-semibold" />
          </div>
        </div>
      </div>
      <div className="mt-8 flex flex-wrap gap-3">
        {contact.phone ? <ButtonLink href={telHref(contact.phone)}>{t('call', { phone: contact.phone })}</ButtonLink> : null}
        {map ? (
          <ButtonLink href={map} target="_blank" rel="noopener noreferrer" variant="secondary">
            {t('map')}
          </ButtonLink>
        ) : null}
      </div>
    </section>
  );
}
