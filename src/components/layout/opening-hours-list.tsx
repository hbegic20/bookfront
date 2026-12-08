import { getTranslations } from 'next-intl/server';
import { openingHoursGroups, type WorkingHoursRow } from '@/lib/tenant/opening-hours';

export async function OpeningHoursList({
  hours,
  locale,
  className = '',
  valueClassName = '',
}: {
  hours: WorkingHoursRow[];
  locale: string;
  className?: string;
  valueClassName?: string;
}) {
  const t = await getTranslations({ locale, namespace: 'footer' });
  const tDays = await getTranslations({ locale, namespace: 'weekdays' });
  const day = (d: number) => tDays(String(d) as '0');

  return (
    <dl className={`grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 ${className}`}>
      {openingHoursGroups(hours).map((g) => (
        <div key={g.from} className="contents">
          <dt>{g.from === g.to ? day(g.from) : `${day(g.from)}–${day(g.to)}`}</dt>
          <dd className={valueClassName}>
            {g.ranges.length === 0 ? t('closed') : g.ranges.map((r) => `${r.opens}–${r.closes}`).join(', ')}
          </dd>
        </div>
      ))}
    </dl>
  );
}
