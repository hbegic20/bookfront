import { getTranslations } from 'next-intl/server';
import { priceLabel } from '@/lib/tenant/display';
import type { PublicService, Tenant } from '@/lib/tenant/get-tenant';

export async function serviceFormatters(tenant: Tenant) {
  const { defaultLocale: locale, currency } = tenant.config;
  const t = await getTranslations({ locale, namespace: 'home' });

  return {
    duration(s: PublicService): string {
      if (s.duration_days) return t('days', { count: s.duration_days });
      if (s.duration_minutes) return t('minutes', { count: s.duration_minutes });
      return '';
    },
    price(s: PublicService): string {
      const p = priceLabel(s.price_from, s.price_to, currency, locale);
      if (p.kind === 'onRequest') return t('priceOnRequest');
      if (p.kind === 'from') return t('priceFrom', { price: p.price });
      if (p.kind === 'exact') return p.price;
      return t('priceRange', { from: p.from, to: p.to });
    },
  };
}
