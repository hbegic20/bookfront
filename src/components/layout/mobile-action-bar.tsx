import { CalendarCheck, MessageCircle, Phone } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { telHref, viberHref } from '@/lib/tenant/display';
import type { TenantConfig } from '@/lib/tenant/schema';

const item =
  'flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[13px] font-semibold focus-visible:outline-2 focus-visible:-outline-offset-4';

export async function MobileActionBar({ config, basePath }: { config: TenantConfig; basePath: string }) {
  const t = await getTranslations({ locale: config.defaultLocale, namespace: 'actionBar' });
  const { phone, viber } = config.contact;

  return (
    <nav
      id="action-bar"
      aria-label={t('label')}
      className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-bg/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-12px_rgb(0_0_0/0.25)] backdrop-blur md:hidden [[data-menu-open]_&]:hidden"
    >
      {phone ? (
        <a href={telHref(phone)} className={`${item} text-fg focus-visible:outline-primary`}>
          <Phone aria-hidden="true" size={20} className="text-primary" />
          {t('call')}
        </a>
      ) : null}
      {phone && viber ? (
        <a href={viberHref(phone)} className={`${item} border-l border-border text-fg focus-visible:outline-primary`}>
          <MessageCircle aria-hidden="true" size={20} className="text-primary" />
          Viber
        </a>
      ) : null}
      <a href={`${basePath}/book`} className={`${item} bg-primary text-primary-fg focus-visible:outline-primary-fg`}>
        <CalendarCheck aria-hidden="true" size={20} />
        {t(config.booking.mode === 'time_slots' ? 'bookSlot' : 'book')}
      </a>
    </nav>
  );
}
