import type { CSSProperties } from 'react';
import type { MinuteSpan } from '@/lib/admin/calendar';
import { formatMinutes } from '@/lib/booking';
import Link from 'next/link';
import { LinkPending } from '@/components/admin/link-pending';

const PX_PER_MIN = 1.6;

export interface ScheduleColumn {
  id: string;
  name: string;
  hours: MinuteSpan[];
  free: MinuteSpan[];
  bookings: {
    id: string;
    start: number;
    end: number;
    title: string;
    detail: string;
    pending: boolean;
    href: string;
  }[];
}

export function DaySchedule({
  columns,
  axis,
  now,
  label,
  freeLabel,
  nowLabel,
  pendingLabel,
}: {
  columns: ScheduleColumn[];
  axis: MinuteSpan;
  now: number | null;
  label: string;
  freeLabel: (from: string, to: string) => string;
  nowLabel: string;
  pendingLabel: string;
}) {
  const height = (axis.end - axis.start) * PX_PER_MIN;
  const at = (m: number) => (m - axis.start) * PX_PER_MIN;
  const place = (s: MinuteSpan): CSSProperties => ({ top: at(s.start), height: Math.max((s.end - s.start) * PX_PER_MIN, 20) });
  const hours = Array.from({ length: (axis.end - axis.start) / 60 + 1 }, (_, i) => axis.start + i * 60);

  return (
    <section aria-label={label} className="overflow-x-auto rounded-brand border border-border">
      <div
        className="grid min-w-full"
        style={{ gridTemplateColumns: `3.5rem repeat(${columns.length}, minmax(11rem, 1fr))` }}
      >
        <div className="sticky left-0 z-20 border-b border-border bg-bg" />
        {columns.map((c) => (
          <p key={c.id} className="truncate border-b border-l border-border bg-bg px-3 py-3 font-semibold">
            {c.name}
          </p>
        ))}

        <div className="sticky left-0 z-20 bg-bg" style={{ height }} aria-hidden="true">
          {hours.map((h) => (
            <span
              key={h}
              className="absolute right-2 -translate-y-1/2 text-[12px] text-muted tabular-nums"
              style={{ top: at(h) + (h === axis.start ? 8 : 0) }}
            >
              {formatMinutes(h)}
            </span>
          ))}
        </div>

        {columns.map((c) => (
          <div key={c.id} className="relative border-l border-border bg-surface" style={{ height }}>
            {c.hours.map((h) => (
              <div key={`h${h.start}`} aria-hidden="true" className="absolute inset-x-0 bg-bg" style={place(h)} />
            ))}
            {hours.map((h) => (
              <div key={`l${h}`} aria-hidden="true" className="absolute inset-x-0 border-t border-border" style={{ top: at(h) }} />
            ))}
            {c.free.map((f) => (
              <p
                key={`f${f.start}`}
                className="absolute inset-x-1.5 overflow-hidden rounded-brand border border-dashed border-primary/50 bg-primary-soft px-2 py-1 text-[13px] font-medium text-fg"
                style={place(f)}
              >
                {freeLabel(formatMinutes(f.start), formatMinutes(f.end))}
              </p>
            ))}
            {c.bookings.map((b) => (
              <Link
                key={b.id}
                href={b.href}
                className={`absolute inset-x-1.5 z-10 flex flex-col overflow-hidden rounded-brand border px-2 py-1 text-[13px] leading-tight hover:z-20 hover:min-h-fit focus-visible:z-20 focus-visible:min-h-fit ${
                  b.pending ? 'border-primary border-2 bg-bg text-fg' : 'border-primary bg-primary text-primary-fg'
                }`}
                style={place(b)}
              >
                <span className="font-semibold">
                  {formatMinutes(b.start)}–{formatMinutes(b.end)} · {b.title}
                </span>
                <span className="truncate">{b.pending ? `${pendingLabel} · ${b.detail}` : b.detail}</span>
                <LinkPending />
              </Link>
            ))}
            {now !== null && now >= axis.start && now <= axis.end ? (
              <div aria-hidden="true" className="absolute inset-x-0 z-30 h-0.5 bg-ink" style={{ top: at(now) }}>
                <span className="absolute -top-2 left-0 size-4 -translate-x-1/2 rounded-full bg-ink" />
              </div>
            ) : null}
          </div>
        ))}
      </div>
      <p className="sr-only">{now !== null ? `${nowLabel} ${formatMinutes(now)}` : ''}</p>
    </section>
  );
}
