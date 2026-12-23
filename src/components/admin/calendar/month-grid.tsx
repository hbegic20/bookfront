import type { DayAvailability, ISODate } from '@/lib/booking';
import Link from 'next/link';
import { LinkPending } from '@/components/admin/link-pending';

const STATE_CLASS: Record<DayAvailability['status'], string> = {
  free: 'border-border bg-bg text-fg hover:border-primary',
  few: 'border-primary/40 bg-primary-soft text-fg hover:border-primary',
  full: 'border-ink bg-ink text-bg',
  closed: 'border-transparent bg-surface text-muted',
};

const PAST_CLASS = 'border-border bg-surface text-muted hover:border-primary';

export function MonthGrid({
  weeks,
  days,
  month,
  today,
  selected,
  capacity,
  hrefFor,
  weekdayLabels,
  cellLabel,
  stateLabel,
  legend,
}: {
  weeks: ISODate[][];
  days: Map<ISODate, DayAvailability>;
  month: string;
  today: ISODate;
  selected: ISODate | null;
  capacity: number;
  hrefFor: (date: ISODate) => string;
  weekdayLabels: string[];
  cellLabel: (day: DayAvailability) => string;
  stateLabel: (day: DayAvailability) => string;
  legend: Record<DayAvailability['status'], string>;
}) {
  return (
    <section className="flex flex-col gap-4">
      <ul className="flex flex-wrap gap-4 text-[13px]">
        {(['free', 'few', 'full', 'closed'] as const).map((s) => (
          <li key={s} className="flex items-center gap-2">
            <span aria-hidden="true" className={`size-3 rounded-sm border ${STATE_CLASS[s]}`} />
            {legend[s]}
          </li>
        ))}
      </ul>
      <div className="grid grid-cols-7 gap-1 md:gap-2">
        {weekdayLabels.map((label) => (
          <p key={label} aria-hidden="true" className="pb-1 text-center text-[13px] font-semibold text-muted">
            {label}
          </p>
        ))}
        {weeks.flat().map((date) => {
          const day = days.get(date);
          if (!day) return <span key={date} />;
          const outside = !date.startsWith(month);
          const past = date < today;
          const isSelected = date === selected;
          return (
            <Link
              key={date}
              href={hrefFor(date)}
              aria-label={cellLabel(day)}
              aria-current={isSelected ? 'date' : undefined}
              className={`relative flex min-h-14 flex-col justify-between rounded-brand border p-1.5 md:min-h-20 md:p-2 ${past && day.status !== 'closed' ? PAST_CLASS : STATE_CLASS[day.status]} ${
                outside ? 'border-dashed' : ''
              } ${isSelected ? 'outline-2 outline-offset-2 outline-primary' : ''}`}
            >
              <span
                className={`text-[15px] leading-none font-bold tabular-nums ${
                  date === today ? 'inline-flex size-7 items-center justify-center self-start rounded-full bg-primary text-primary-fg' : ''
                }`}
              >
                {Number(date.slice(8))}
              </span>
              {day.status === 'closed' ? null : (
                <span className="flex flex-col gap-1">
                  {past ? null : <span className="hidden text-[12px] leading-tight font-medium md:block">{stateLabel(day)}</span>}
                  <span aria-hidden="true" className="flex gap-0.5">
                    {Array.from({ length: Math.min(capacity, 8) }, (_, i) => (
                      <span
                        key={i}
                        className={`h-1.5 flex-1 rounded-full ${
                          i < Math.round((Math.min(day.used, capacity) / capacity) * Math.min(capacity, 8))
                            ? day.status === 'full' && !past
                              ? 'bg-bg'
                              : past
                                ? 'bg-muted'
                                : 'bg-primary'
                            : day.status === 'full' && !past
                              ? 'bg-bg/30'
                              : 'bg-border'
                        }`}
                      />
                    ))}
                  </span>
                </span>
              )}
              <LinkPending />
            </Link>
          );
        })}
      </div>
    </section>
  );
}
