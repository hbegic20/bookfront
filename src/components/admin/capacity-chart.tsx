import type { CapacityDay } from '@/lib/admin/dashboard';

export function CapacityChart({
  title,
  days,
  capacity,
  today,
  dayLabel,
  valueLabel,
  legend,
  closedLabel,
}: {
  title: string;
  days: CapacityDay[];
  capacity: number;
  today: string;
  dayLabel: (date: string) => string;
  valueLabel: (day: CapacityDay) => string;
  legend: { busy: string; full: string; free: string };
  closedLabel: string;
}) {
  return (
    <section className="rounded-brand border border-border p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        <ul className="flex flex-wrap gap-4 text-[13px]">
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="size-3 rounded-sm bg-primary" />
            {legend.busy}
          </li>
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="size-3 rounded-sm bg-ink" />
            {legend.full}
          </li>
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="size-3 rounded-sm border border-border bg-primary-soft" />
            {legend.free}
          </li>
        </ul>
      </div>
      <ul className="mt-6 grid auto-cols-fr grid-flow-col gap-2 md:gap-4">
        {days.map((d) => (
          <li key={d.date} className="flex min-w-0 flex-col items-center gap-2">
            <span className={`flex h-8 items-end text-center text-[12px] leading-tight font-semibold tabular-nums md:text-[13px] ${d.state === 'closed' ? 'text-muted' : ''}`}>
              {d.state === 'closed' ? closedLabel : valueLabel(d)}
            </span>
            <span className="relative block h-36 w-full max-w-14 overflow-hidden rounded-brand bg-primary-soft">
              {d.state === 'closed' || d.used === 0 ? null : (
                <span
                  className={`absolute inset-x-0 bottom-0 ${d.state === 'full' ? 'bg-ink' : 'bg-primary'}`}
                  style={{ height: `${Math.min(100, (d.used / capacity) * 100)}%` }}
                />
              )}
            </span>
            <span className={`text-[13px] ${d.date === today ? 'font-bold text-fg' : 'text-muted'}`}>{dayLabel(d.date)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
