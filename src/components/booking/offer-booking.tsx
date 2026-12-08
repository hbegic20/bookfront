'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { createBookingFromQuoteAction } from '@/app/[tenant]/book/actions';
import { dayOptions, type DayModeData } from '@/lib/booking';
import { DayPicker } from './day-picker';
import { FlowHeader } from './flow-header';
import { Summary, useFormatDay } from './parts';

const RETRY = new Set(['day_full', 'day_closed', 'too_late', 'date_out_of_range']);

export function OfferBooking({
  slug,
  token,
  basePath,
  tenantName,
  customerName,
  what,
  service,
  price,
  duration,
  days,
  status,
  bookedOn,
  dropOffTime,
  dayData,
}: {
  slug: string;
  token: string;
  basePath: string;
  tenantName: string;
  customerName: string;
  what: string;
  service: string;
  price: string;
  duration: string;
  days: number;
  status: 'new' | 'quoted' | 'accepted' | 'declined';
  bookedOn: string | null;
  dropOffTime: string;
  dayData: DayModeData | null;
}) {
  const t = useTranslations('offer');
  const tBooking = useTranslations('booking');
  const tErrors = useTranslations('errors');
  const router = useRouter();
  const formatDay = useFormatDay();
  const [pending, startTransition] = useTransition();
  const [date, setDate] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [booked, setBooked] = useState<string | null>(null);
  const options = useMemo(() => (dayData ? dayOptions(dayData, days) : []), [dayData, days]);

  function confirm() {
    if (!date) return;
    startTransition(async () => {
      setError(null);
      const result = await createBookingFromQuoteAction({ slug, token, startDate: date });
      if (result.ok) {
        setBooked(date);
        window.scrollTo({ top: 0 });
        return;
      }
      setError(result.error);
      if (RETRY.has(result.error)) {
        setDate(null);
        router.refresh();
      }
    });
  }

  const offerSummary = (
    <Summary
      heading={t('title')}
      title={price}
      rows={[
        [t('service'), service],
        [t('days'), duration],
      ]}
    />
  );

  return (
    <div>
      <FlowHeader
        tenantName={tenantName}
        title={booked ? t('done') : t('title')}
        back={{ href: basePath || '/', label: tBooking('backHome') }}
      />
      <div className="mx-auto flex max-w-xl flex-col gap-5 px-4 py-6">
        {error ? (
          <p role="alert" className="rounded-brand border border-primary bg-primary-soft px-4 py-3 font-medium text-fg">
            {tErrors(error)}
          </p>
        ) : null}

        {booked ? (
          <>
            <p className="text-lg">{t('doneBody', { date: formatDay(booked), time: dropOffTime })}</p>
            {offerSummary}
          </>
        ) : status === 'accepted' ? (
          <>
            <p className="text-lg">{t('accepted', { date: bookedOn ? formatDay(bookedOn) : '' })}</p>
            {offerSummary}
          </>
        ) : status !== 'quoted' ? (
          <p className="text-lg">{t('closed')}</p>
        ) : (
          <>
            <p className="text-lg">{t('greeting', { name: customerName, what })}</p>
            {offerSummary}
            <h2 className="mt-2 text-lg font-semibold">{t('pickDay')}</h2>
            <DayPicker days={options} selected={date} dropOffTime={dropOffTime} onPick={setDate} />
            <button
              type="button"
              onClick={confirm}
              disabled={!date || pending}
              className="sticky bottom-4 min-h-12 w-full rounded-brand bg-primary px-5 text-lg font-semibold text-primary-fg shadow-lg hover:bg-primary/90 disabled:opacity-60"
            >
              {pending ? tBooking('sending') : date ? t('confirm', { date: formatDay(date) }) : t('pickFirst')}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
