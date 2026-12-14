'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import type { DayAvailability } from '@/lib/booking';
import { capitalize } from '@/lib/text';
import { OptionButton, useFormatDay } from './parts';

const PAGE = 14;

export function DayPicker({
  days,
  selected,
  dropOffTime,
  onPick,
}: {
  days: DayAvailability[];
  selected: string | null;
  dropOffTime: string;
  onPick: (date: string) => void;
}) {
  const t = useTranslations('booking');
  const formatDay = useFormatDay();
  const [visible, setVisible] = useState(PAGE);

  return (
    <div>
      <p className="mb-4 text-muted">{t('dropOffAt', { time: dropOffTime })}</p>
      {days.length === 0 ? (
        <p className="font-medium">{t('noDays')}</p>
      ) : (
        <>
          <ul className="flex flex-col gap-2">
            {days.slice(0, visible).map((d) => (
              <li key={d.date}>
                <OptionButton selected={d.date === selected} disabled={!d.canStart} onClick={() => onPick(d.date)}>
                  <span className="flex items-center justify-between gap-3">
                    <span className="font-semibold">{capitalize(formatDay(d.date))}</span>
                    <span className="shrink-0 text-sm">
                      {!d.canStart ? t('status.full') : d.status === 'few' ? t('status.few', { count: d.free }) : t('status.free')}
                    </span>
                  </span>
                </OptionButton>
              </li>
            ))}
          </ul>
          {visible < days.length ? (
            <button
              type="button"
              onClick={() => setVisible((n) => n + PAGE)}
              className="mt-4 min-h-11 w-full rounded-brand border border-border px-5 font-semibold text-fg hover:bg-surface"
            >
              {t('showMore')}
            </button>
          ) : null}
        </>
      )}
    </div>
  );
}
