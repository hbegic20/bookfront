import { addDays, type ISODate } from '../booking/dates';
import { makeIsOpen, occupiedDays } from '../booking/day-capacity';
import { weekOf, type BookingStatus } from './dashboard';

const DAY_STATUSES: BookingStatus[] = [
  'pending',
  'confirmed',
  'waiting_material',
  'in_progress',
  'ready',
  'completed',
  'cancelled',
  'no_show',
];
const SLOT_STATUSES: BookingStatus[] = ['pending', 'confirmed', 'completed', 'cancelled', 'no_show'];

export function statusOptions(mode: 'day_capacity' | 'time_slots'): BookingStatus[] {
  return mode === 'day_capacity' ? DAY_STATUSES : SLOT_STATUSES;
}

export function isBookingStatus(value: string): value is BookingStatus {
  return (DAY_STATUSES as string[]).includes(value);
}

export function weekStart(param: string | undefined, today: ISODate): ISODate {
  const valid = param && /^\d{4}-\d{2}-\d{2}$/.test(param) && !Number.isNaN(Date.parse(`${param}T00:00:00Z`));
  return weekOf(valid ? param : today)[0]!;
}

export function shiftWeek(monday: ISODate, weeks: number): ISODate {
  return addDays(monday, weeks * 7);
}

export function jobDays(
  job: { startDate: ISODate; days: number },
  openWeekdays: number[],
  closures: ISODate[] = [],
): ISODate[] {
  return occupiedDays(job.startDate, job.days, makeIsOpen(openWeekdays, closures));
}

export function dayAgenda<T extends { startDate: ISODate; days: number }>(
  jobs: T[],
  week: ISODate[],
  openWeekdays: number[],
  closures: ISODate[] = [],
): Map<ISODate, T[]> {
  const agenda = new Map<ISODate, T[]>(week.map((d) => [d, []]));
  for (const job of jobs) {
    for (const d of jobDays(job, openWeekdays, closures)) agenda.get(d)?.push(job);
  }
  return agenda;
}
