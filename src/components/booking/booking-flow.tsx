'use client';

import { useMemo, useState, useTransition, type FormEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { createDayBookingAction, createSlotBookingAction } from '@/app/[tenant]/book/actions';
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

const RETRY_ERRORS = new Set(['day_full', 'day_closed', 'slot_taken', 'too_late', 'outside_working_hours', 'date_out_of_range']);
const PAGE = 14;

const inputClass =
  'min-h-11 w-full rounded-brand border border-border bg-bg px-3 py-2 text-fg placeholder:text-muted focus:border-primary focus:outline-2 focus:outline-primary';

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function utcDate(d: string): Date {
  return new Date(`${d}T00:00:00Z`);
}

export function BookingFlow({
  slug,
  basePath,
  tenantName,
  mode,
  timezone,
  dropOffTime,
  showStaffPicker,
  services,
  staff,
  dayData,
  slotData,
}: {
  slug: string;
  basePath: string;
  tenantName: string;
  mode: Mode;
  timezone: string;
  dropOffTime: string;
  showStaffPicker: boolean;
  services: ServiceOption[];
  staff: StaffOption[];
  dayData: DayModeData | null;
  slotData: SlotModeData | null;
}) {
  const t = useTranslations('booking');
  const tErrors = useTranslations('errors');
  const tDays = useTranslations('weekdays');
  const tDaysLong = useTranslations('weekdaysLong');
  const tMonths = useTranslations('months');
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const steps: Step[] =
    mode === 'day_capacity'
      ? ['service', 'day', 'details']
      : ['service', ...(showStaffPicker && staff.length > 1 ? (['staff'] as const) : []), 'time', 'details'];

  const [stepIndex, setStepIndex] = useState(0);
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [staffId, setStaffId] = useState('any');
  const [date, setDate] = useState<string | null>(null);
  const [slotStart, setSlotStart] = useState<number | null>(null);
  const [visibleDays, setVisibleDays] = useState(PAGE);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ phone: string } | null>(null);

  const step = steps[stepIndex]!;
  const service = services.find((s) => s.id === serviceId) ?? null;

  const formatDay = (d: string) => {
    const dt = utcDate(d);
    return t('dayLong', {
      weekday: tDaysLong(String(dt.getUTCDay()) as '0'),
      day: dt.getUTCDate(),
      month: tMonths(String(dt.getUTCMonth() + 1) as '1'),
    });
  };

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
        setDone({ phone: customer.phone });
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
      <div className="bg-primary text-primary-fg">
        <div className="mx-auto max-w-xl px-4 pt-4 pb-5">
          <div className="flex items-center gap-3">
            {stepIndex === 0 || done ? (
              <a
                href={basePath || '/'}
                aria-label={t('backHome')}
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-brand border border-primary-fg/70 hover:bg-primary-fg/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-fg"
              >
                <BackIcon />
              </a>
            ) : (
              <button
                type="button"
                onClick={back}
                aria-label={t('back')}
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-brand border border-primary-fg/70 hover:bg-primary-fg/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-fg"
              >
                <BackIcon />
              </button>
            )}
            <p className="font-heading text-lg font-bold">{tenantName}</p>
          </div>
          {done ? null : <p className="mt-5 text-[13px]">{t('stepOf', { step: stepIndex + 1, total: steps.length })}</p>}
          <h1 className={`text-[26px] leading-tight font-bold ${done ? 'mt-5' : 'mt-1'}`}>{title}</h1>
          <div className="mt-4 flex gap-1.5" aria-hidden="true">
            {steps.map((s, i) => (
              <span key={s} className={`h-1.5 flex-1 rounded-full ${done || i <= stepIndex ? 'bg-primary-fg' : 'bg-primary-fg/30'}`} />
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-xl px-4 py-6">
        {error ? (
          <p role="alert" className="mb-5 rounded-brand border border-primary bg-primary-soft px-4 py-3 font-medium text-fg">
            {tErrors(error)}
          </p>
        ) : null}

        {done ? (
          <div className="flex flex-col gap-5">
            <Summary
              rows={[
                [t('summary.service'), service?.name ?? ''],
                ...(mode === 'time_slots' ? ([[t('summary.staff'), staffName(staffId)]] as [string, string][]) : []),
              ]}
              title={whenLabel}
            />
            <p className="text-muted">{t('doneContact', { phone: done.phone })}</p>
            <a
              href={basePath || '/'}
              className="inline-flex min-h-11 items-center justify-center rounded-brand border border-border px-5 font-semibold text-fg hover:bg-surface"
            >
              {t('backHome')}
            </a>
          </div>
        ) : null}

        {!done && step === 'service' ? (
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
          <div>
            <p className="mb-4 text-muted">{t('dropOffAt', { time: dropOffTime })}</p>
            {days.length === 0 ? (
              <p className="font-medium">{t('noDays')}</p>
            ) : (
              <>
                <ul className="flex flex-col gap-2">
                  {days.slice(0, visibleDays).map((d) => (
                    <li key={d.date}>
                      <OptionButton
                        selected={d.date === date}
                        disabled={!d.canStart}
                        onClick={() => {
                          setDate(d.date);
                          next();
                        }}
                      >
                        <span className="flex items-center justify-between gap-3">
                          <span className="font-semibold">{capitalize(formatDay(d.date))}</span>
                          <span className="shrink-0 text-sm">
                            {!d.canStart
                              ? t('status.full')
                              : d.status === 'few'
                                ? t('status.few', { count: d.free })
                                : t('status.free')}
                          </span>
                        </span>
                      </OptionButton>
                    </li>
                  ))}
                </ul>
                {visibleDays < days.length ? (
                  <button
                    type="button"
                    onClick={() => setVisibleDays((n) => n + PAGE)}
                    className="mt-4 min-h-11 w-full rounded-brand border border-border px-5 font-semibold text-fg hover:bg-surface"
                  >
                    {t('showMore')}
                  </button>
                ) : null}
              </>
            )}
          </div>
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
                        className={`flex h-[72px] w-16 flex-col items-center justify-center rounded-brand border text-center ${
                          selected
                            ? 'border-primary bg-primary text-primary-fg'
                            : full
                              ? 'border-border bg-surface text-muted'
                              : 'border-border bg-bg text-fg hover:border-primary'
                        }`}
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
                        className={`min-h-11 w-full rounded-brand border font-semibold tabular-nums ${
                          s.start === slotStart
                            ? 'border-primary bg-primary text-primary-fg'
                            : 'border-border bg-bg text-fg hover:border-primary'
                        }`}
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
            <Field label={t('name')} htmlFor="name">
              <input id="name" name="name" required minLength={2} maxLength={80} autoComplete="name" className={inputClass} />
            </Field>
            <Field label={t('phone')} htmlFor="phone" hint={t('phoneHint')}>
              <input
                id="phone"
                name="phone"
                type="tel"
                inputMode="tel"
                required
                minLength={6}
                maxLength={30}
                autoComplete="tel"
                aria-describedby="phone-hint"
                className={inputClass}
              />
            </Field>
            <Field label={t('email')} htmlFor="email">
              <input id="email" name="email" type="email" autoComplete="email" className={inputClass} />
            </Field>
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
              className="min-h-12 w-full rounded-brand bg-primary px-5 text-lg font-semibold text-primary-fg hover:bg-primary/90 disabled:opacity-70"
            >
              {pending ? t('sending') : t('submit')}
            </button>
          </form>
        ) : null}
      </div>
    </div>
  );
}

function OptionButton({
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
      className={`min-h-14 w-full rounded-brand border px-4 py-3 text-left transition-colors ${
        selected
          ? 'border-primary bg-primary text-primary-fg'
          : disabled
            ? 'border-border bg-surface text-muted'
            : 'border-border bg-bg text-fg hover:border-primary'
      }`}
    >
      {children}
    </button>
  );
}

function Summary({ heading, title, rows }: { heading?: string; title: string; rows: [string, string][] }) {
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

function Field({ label, htmlFor, hint, children }: { label: string; htmlFor: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="font-medium">
        {label}
      </label>
      {children}
      {hint ? (
        <p id={`${htmlFor}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function BackIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M15 18l-6-6 6-6" />
    </svg>
  );
}
