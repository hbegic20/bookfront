'use client';

import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';

export const RETRY_ERRORS = new Set(['day_full', 'day_closed', 'slot_taken', 'too_late', 'outside_working_hours', 'date_out_of_range']);

export function optionClass(selected: boolean, disabled = false): string {
  return selected
    ? 'border-primary bg-primary text-primary-fg'
    : disabled
      ? 'border-border bg-surface text-muted'
      : 'border-border bg-bg text-fg hover:border-primary';
}

export function utcDate(d: string): Date {
  return new Date(`${d}T00:00:00Z`);
}

export function useFormatDay() {
  const t = useTranslations('booking');
  const tDaysLong = useTranslations('weekdaysLong');
  const tMonths = useTranslations('months');
  return (d: string) => {
    const dt = utcDate(d);
    return t('dayLong', {
      weekday: tDaysLong(String(dt.getUTCDay()) as '0'),
      day: dt.getUTCDate(),
      month: tMonths(String(dt.getUTCMonth() + 1) as '1'),
    });
  };
}

export function OptionButton({
  selected,
  disabled = false,
  onClick,
  children,
}: {
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      className={`min-h-14 w-full rounded-brand border px-4 py-3 text-left transition-colors ${optionClass(selected, disabled)}`}
    >
      {children}
    </button>
  );
}

export function Summary({ heading, title, rows }: { heading?: string; title: string; rows: [string, string][] }) {
  return (
    <div className="rounded-brand bg-surface p-4">
      {heading ? <h2 className="text-[13px] font-semibold tracking-[0.08em] text-muted uppercase">{heading}</h2> : null}
      <p className={`text-lg font-semibold ${heading ? 'mt-2' : ''}`}>{title}</p>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted">{label}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
