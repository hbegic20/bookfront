import { addDays, dateRange, weekday, type ISODate } from './dates';

export interface ExistingDayBooking {
  startDate: ISODate;
  days: number;
}

export interface DayCapacityInput {
  from: ISODate;
  to: ISODate;
  capacityPerDay: number;
  openWeekdays: number[];
  closures?: ISODate[];
  bookings: ExistingDayBooking[];
  jobDays: number;
  fewThreshold?: number;
}

export type DayStatus = 'closed' | 'full' | 'few' | 'free';

export interface DayAvailability {
  date: ISODate;
  status: DayStatus;
  used: number;
  free: number;
  canStart: boolean;
}

const MAX_LOOKAHEAD = 366;

export function makeIsOpen(openWeekdays: number[], closures: ISODate[] = []) {
  const open = new Set(openWeekdays);
  const closed = new Set(closures);
  return (date: ISODate) => open.has(weekday(date)) && !closed.has(date);
}

export function occupiedDays(
  start: ISODate,
  days: number,
  isOpen: (d: ISODate) => boolean,
): ISODate[] {
  if (days < 1 || !isOpen(start)) return [];
  const out: ISODate[] = [];
  let d = start;
  let guard = 0;
  while (out.length < days) {
    if (isOpen(d)) out.push(d);
    d = addDays(d, 1);
    if (++guard > MAX_LOOKAHEAD) throw new Error('No open days found within a year');
  }
  return out;
}

export function getDayAvailability(input: DayCapacityInput): DayAvailability[] {
  const { capacityPerDay, jobDays, bookings } = input;
  if (capacityPerDay < 1) throw new Error('capacityPerDay must be at least 1');
  if (jobDays < 1) throw new Error('jobDays must be at least 1');
  const few = input.fewThreshold ?? 1;
  const isOpen = makeIsOpen(input.openWeekdays, input.closures);

  const usage = new Map<ISODate, number>();
  for (const b of bookings) {
    for (const d of occupiedDays(b.startDate, b.days, isOpen)) {
      usage.set(d, (usage.get(d) ?? 0) + 1);
    }
  }
  const used = (d: ISODate) => usage.get(d) ?? 0;

  return dateRange(input.from, input.to).map((date) => {
    if (!isOpen(date)) {
      return { date, status: 'closed', used: 0, free: 0, canStart: false };
    }
    const u = used(date);
    const free = Math.max(0, capacityPerDay - u);
    const status: DayStatus = free === 0 ? 'full' : free <= few ? 'few' : 'free';
    const span = occupiedDays(date, jobDays, isOpen);
    const canStart = span.every((d) => used(d) < capacityPerDay);
    return { date, status, used: u, free, canStart };
  });
}
