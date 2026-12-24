'use client';

import { useMemo, useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { createDayBookingAction, createSlotBookingAction } from '@/app/[tenant]/book/actions';
import { Alert } from '@/components/ui/alert';
import { bigButton, primaryButton, quietLinkButton } from '@/components/ui/styles';
import {
  busyOn,
  dayOptions,
  pickStaffForAny,
  slotDays,
  slotsForDay,
  zonedTimeToUtc,
  type DayModeData,
  type SlotModeData,
} from '@/lib/booking';
import { HONEYPOT_FIELD } from '@/lib/spam/limits';
import { capitalize } from '@/lib/text';
import { DayPicker } from './day-picker';
import { CustomerFields } from './customer-fields';
import { Field, inputClass } from './field';
import { FlowHeader } from './flow-header';
import { optionClass, OptionButton, RETRY_ERRORS, Summary, useFormatDay, utcDate } from './parts';

export interface ServiceOption {
  id: string;
  name: string;
  description: string;
  duration: string;
  price: string;
  durationDays: number | null;
  durationMinutes: number | null;
}

export interface StaffOption {
  id: string;
  name: string;
  bio: string;
}

type Mode = 'day_capacity' | 'time_slots';
type Step = 'service' | 'staff' | 'day' | 'time' | 'details';

export function BookingFlow({
  slug,
  basePath,
  tenantName,
  mode,
  timezone,
  dropOffTime,
  showStaffPicker,
  services,
  initialServiceId,
  staff,
  dayData,
  slotData,
  quoteHref,
  statusPage,
}: {
  slug: string;
  basePath: string;
  tenantName: string;
  mode: Mode;
  timezone: string;
  dropOffTime: string;
  showStaffPicker: boolean;
  services: ServiceOption[];
  initialServiceId: string | null;
  staff: StaffOption[];
  dayData: DayModeData | null;
  slotData: SlotModeData | null;
  quoteHref: string | null;
  statusPage: boolean;
}) {
  const t = useTranslations('booking');
  const tErrors = useTranslations('errors');
  const tQuote = useTranslations('quote');
  const tDays = useTranslations('weekdays');
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const steps: Step[] =
    mode === 'day_capacity'
      ? ['service', 'day', 'details']
      : ['service', ...(showStaffPicker && staff.length > 1 ? (['staff'] as const) : []), 'time', 'details'];

  const [stepIndex, setStepIndex] = useState(initialServiceId ? 1 : 0);
  const [serviceId, setServiceId] = useState<string | null>(initialServiceId);
  const [staffId, setStaffId] = useState('any');
  const [date, setDate] = useState<string | null>(null);
  const [slotStart, setSlotStart] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ phone: string; token: string } | null>(null);

  const step = steps[stepIndex]!;
  const service = services.find((s) => s.id === serviceId) ?? null;

  const formatDay = useFormatDay();

  const days = useMemo(
    () => (dayData && service?.durationDays ? dayOptions(dayData, service.durationDays) : []),
    [dayData, service],
  );

  const slotDayOptions = useMemo(() => {
    if (!slotData || !service?.durationMinutes) return [];
    return slotDays(slotData, staffId).map((d) => ({
      date: d,
      slots: slotsForDay(slotData, d, service.durationMinutes!, staffId),
    }));
  }, [slotData, service, staffId]);

  const activeSlotDay =
    slotDayOptions.find((o) => o.date === date) ?? slotDayOptions.find((o) => o.slots.length > 0) ?? null;
  const slot = activeSlotDay?.slots.find((s) => s.start === slotStart) ?? null;
  const staffName = (id: string) => staff.find((s) => s.id === id)?.name ?? '';

  function go(index: number) {
    setStepIndex(index);
    window.scrollTo({ top: 0 });
  }

  function next() {
    setError(null);
    go(stepIndex + 1);
  }

  function back() {
    setError(null);
    go(stepIndex - 1);
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!service) return;
    const form = new FormData(e.currentTarget);
    const customer = {
      name: String(form.get('name') ?? ''),
      phone: String(form.get('phone') ?? ''),
      email: String(form.get('email') ?? ''),
      website: String(form.get(HONEYPOT_FIELD) ?? ''),
      note: String(form.get('note') ?? ''),
    };

    startTransition(async () => {
      setError(null);
      let result;
      if (mode === 'day_capacity') {
        if (!date) return;
        result = await createDayBookingAction({ slug, serviceId: service.id, startDate: date, ...customer });
      } else {
        if (!slotData || !activeSlotDay || !slot) return;
        const chosen = staffId === 'any' ? pickStaffForAny(slot, busyOn(slotData, activeSlotDay.date)) : staffId;
        if (!chosen) return;
        result = await createSlotBookingAction({
          slug,
          serviceId: service.id,
          staffId: chosen,
          startsAt: zonedTimeToUtc(activeSlotDay.date, slot.start, timezone).toISOString(),
          ...customer,
        });
        if (result.ok) setStaffId(chosen);
      }

      if (result.ok) {
        setDone({ phone: customer.phone, token: result.publicToken });
        window.scrollTo({ top: 0 });
        return;
      }
      setError(result.error);
      if (RETRY_ERRORS.has(result.error)) {
        setSlotStart(null);
        if (mode === 'day_capacity') setDate(null);
        router.refresh();
        go(steps.indexOf(mode === 'day_capacity' ? 'day' : 'time'));
      }
    });
  }

  const title = done
    ? t('done')
    : {
        service: t(`chooseService.${mode}`),
        staff: t('chooseStaff'),
        day: t('chooseDay'),
        time: t('chooseTime'),
        details: t('yourDetails'),
      }[step];

  const whenLabel =
    mode === 'day_capacity'
      ? date
        ? t('doneDay', { date: formatDay(date), time: dropOffTime })
        : ''
      : activeSlotDay && slot
        ? t('doneSlot', { date: formatDay(activeSlotDay.date), time: slot.label })
        : '';

  return (
    <div>
      <FlowHeader
        tenantName={tenantName}
        title={title}
        back={stepIndex === 0 || done ? { href: basePath || '/', label: t('backHome') } : { onClick: back, label: t('back') }}
        stepLabel={done ? undefined : t('stepOf', { step: stepIndex + 1, total: steps.length })}
        progress={{ total: steps.length, done: done ? steps.length : stepIndex + 1 }}
      />

      <div className="mx-auto max-w-xl px-4 py-6">
        {error ? (
          <Alert className="mb-5">{tErrors(error)}</Alert>
        ) : null}

        {done ? (
          <div className="flex flex-col gap-5">
            <p className="inline-flex w-fit items-center gap-2 rounded-full bg-primary-soft px-3 py-1 text-sm font-semibold text-fg">
              <span aria-hidden="true" className="size-2 rounded-full bg-primary" />
              {t('donePending')}
            </p>
            <Summary
              rows={[
                [t('summary.service'), service?.name ?? ''],
                ...(mode === 'time_slots' ? ([[t('summary.staff'), staffName(staffId)]] as [string, string][]) : []),
              ]}
              title={whenLabel}
            />
            <p className="text-muted">{t('doneContact', { phone: done.phone })}</p>
            {statusPage ? (
              <a href={`${basePath}/status/${done.token}`} className={`${primaryButton} inline-flex items-center justify-center`}>
                {t('followStatus')}
              </a>
            ) : null}
            <a
              href={basePath || '/'}
              className={quietLinkButton}
            >
              {t('backHome')}
            </a>
          </div>
        ) : null}

        {!done && step === 'service' ? (
          <>
            <ul className="flex flex-col gap-3">
              {services.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    aria-pressed={s.id === serviceId}
                    onClick={() => {
                      if (s.id !== serviceId) {
                        setDate(null);
                        setSlotStart(null);
                      }
                      setServiceId(s.id);
                      next();
                    }}
                    className={`w-full rounded-brand border-2 bg-bg p-4 text-left transition-colors hover:border-primary ${
                      s.id === serviceId ? 'border-primary' : 'border-border'
                    }`}
                  >
                    <span className="block text-lg font-semibold">{s.name}</span>
                    {s.description ? <span className="mt-1 block text-sm text-muted">{s.description}</span> : null}
                    <span className="mt-3 flex items-center justify-between gap-3">
                      <span className="rounded-full bg-surface px-3 py-1 text-[13px] font-medium">{s.duration}</span>
                      <span className="font-bold">{s.price}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {quoteHref ? (
              <a href={quoteHref} className="mt-6 inline-flex min-h-11 items-center font-semibold text-primary underline-offset-4 hover:underline">
                {tQuote('link')}
              </a>
            ) : null}
          </>
        ) : null}

        {!done && step === 'staff' ? (
          <ul className="flex flex-col gap-3">
            {[{ id: 'any', name: t('anyStaff'), bio: t('anyStaffHint') }, ...staff].map((s) => (
              <li key={s.id}>
                <OptionButton
                  selected={s.id === staffId}
                  onClick={() => {
                    if (s.id !== staffId) {
                      setDate(null);
                      setSlotStart(null);
                    }
                    setStaffId(s.id);
                    next();
                  }}
                >
                  <span className="block font-semibold">{s.name}</span>
                  {s.bio ? <span className="block text-sm opacity-80">{s.bio}</span> : null}
                </OptionButton>
              </li>
            ))}
          </ul>
        ) : null}

        {!done && step === 'day' ? (
          <DayPicker
            days={days}
            selected={date}
            dropOffTime={dropOffTime}
            onPick={(d) => {
              setDate(d);
              next();
            }}
          />
        ) : null}

        {!done && step === 'time' ? (
          slotDayOptions.length === 0 ? (
            <p className="font-medium">{t('noDays')}</p>
          ) : (
            <div>
              <h2 className="mb-3 text-[13px] font-semibold tracking-[0.08em] text-muted uppercase">{t('pickDay')}</h2>
              <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2">
                {slotDayOptions.map((o) => {
                  const selected = o.date === activeSlotDay?.date;
                  const full = o.slots.length === 0;
                  const d = utcDate(o.date);
                  return (
                    <li key={o.date} className="shrink-0">
                      <button
                        type="button"
                        aria-pressed={selected}
                        aria-label={`${capitalize(formatDay(o.date))}${full ? `, ${t('status.full')}` : ''}`}
                        disabled={full}
                        onClick={() => {
                          setDate(o.date);
                          setSlotStart(null);
                        }}
                        className={`flex h-[72px] w-16 flex-col items-center justify-center rounded-brand border text-center ${optionClass(selected, full)}`}
                      >
                        <span className="text-[13px]">{tDays(String(d.getUTCDay()) as '0')}</span>
                        <span className="text-xl font-bold">{d.getUTCDate()}</span>
                        {full ? <span className="text-[10px] leading-none">{t('status.full')}</span> : null}
                      </button>
                    </li>
                  );
                })}
              </ul>

              <h2 className="mt-6 mb-3 text-[13px] font-semibold tracking-[0.08em] text-muted uppercase">
                {t('pickTime')}
                {activeSlotDay ? ` · ${formatDay(activeSlotDay.date)}` : ''}
              </h2>
              {!activeSlotDay || activeSlotDay.slots.length === 0 ? (
                <p className="font-medium">{t('noSlots')}</p>
              ) : (
                <ul className="grid grid-cols-[repeat(auto-fill,minmax(88px,1fr))] gap-2">
                  {activeSlotDay.slots.map((s) => (
                    <li key={s.start}>
                      <button
                        type="button"
                        aria-pressed={s.start === slotStart}
                        onClick={() => {
                          setDate(activeSlotDay.date);
                          setSlotStart(s.start);
                          next();
                        }}
                        className={`min-h-11 w-full rounded-brand border font-semibold tabular-nums ${optionClass(s.start === slotStart)}`}
                      >
                        {s.label}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )
        ) : null}

        {!done && step === 'details' ? (
          <form onSubmit={submit} className="flex flex-col gap-5">
            <Summary
              heading={t('summaryTitle')}
              rows={[
                [t('summary.service'), service?.name ?? ''],
                ...(mode === 'time_slots' && staffId !== 'any'
                  ? ([[t('summary.staff'), staffName(staffId)]] as [string, string][])
                  : []),
              ]}
              title={whenLabel}
            />
            <CustomerFields />
            <Field label={t('note')} htmlFor="note">
              <textarea
                id="note"
                name="note"
                rows={3}
                maxLength={1000}
                placeholder={t(`notePlaceholder.${mode}`)}
                className={inputClass}
              />
            </Field>
            <button
              type="submit"
              disabled={pending}
              className={`${bigButton} w-full`}
            >
              {pending ? t('sending') : t('submit')}
            </button>
          </form>
        ) : null}
      </div>
    </div>
  );
}
