import { hasLocale } from 'next-intl';
import { getRequestConfig } from 'next-intl/server';

export const locales = ['bs', 'en'] as const;

export default getRequestConfig(async ({ locale, requestLocale }) => {
  const requested = locale ?? (await requestLocale);
  const resolved = hasLocale(locales, requested) ? requested : 'bs';
  return { locale: resolved, messages: (await import(`../../messages/${resolved}.json`)).default };
});
