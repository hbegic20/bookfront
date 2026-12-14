import { getTranslations } from 'next-intl/server';
import { OpeningHoursList } from '@/components/layout/opening-hours-list';
import { ButtonLink } from '@/components/ui/button-link';
import { fullAddress, mapHref, telHref } from '@/lib/tenant/display';
import { getWorkingHours } from '@/lib/tenant/get-tenant';
import { container, sectionTitle, sectionY, type SectionProps } from './types';

const term = 'text-[13px] font-semibold tracking-[0.08em] text-muted uppercase';

export async function Contact({ tenant }: SectionProps) {
  const { contact, defaultLocale: locale } = tenant.config;
  const [t, tSections, hours] = await Promise.all([
    getTranslations({ locale, namespace: 'home' }),
    getTranslations({ locale, namespace: 'sections' }),
    getWorkingHours(tenant.id),
  ]);
  const address = fullAddress(contact);
  const map = mapHref(contact);

  return (
    <section id="contact" className={`${container} ${sectionY} scroll-mt-16`}>
      <h2 className={sectionTitle}>{tSections('contact')}</h2>
      <div className="mt-10 grid gap-8 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
        {address ? (
          <div>
            <h3 className={term}>{t('contactAddress')}</h3>
            <p className="mt-2 text-lg font-semibold normal-case">{address}</p>
          </div>
        ) : null}
        {contact.phone ? (
          <div>
            <h3 className={term}>{t('contactPhone')}</h3>
            <a href={telHref(contact.phone)} className="mt-2 inline-block text-lg font-semibold text-primary hover:underline">
              {contact.phone}
            </a>
          </div>
        ) : null}
        <div>
          <h3 className={term}>{t('contactHours')}</h3>
          <OpeningHoursList hours={hours} locale={locale} className="mt-2" valueClassName="font-semibold" />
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
