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

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const isValidDate = (d: string | undefined): d is ISODate =>
  Boolean(d && ISO_DATE.test(d) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`)) && new Date(`${d}T00:00:00Z`).toISOString().startsWith(d));

export function dayParam(param: string | undefined, today: ISODate): ISODate {
  return isValidDate(param) ? param : today;
}

export function monthStart(param: string | undefined, today: ISODate): ISODate {
  const month = param && /^\d{4}-(0[1-9]|1[0-2])$/.test(param) ? param : today.slice(0, 7);
  return `${month}-01`;
}

export function shiftMonth(first: ISODate, months: number): ISODate {
  const d = new Date(`${first}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + months, 1);
  return d.toISOString().slice(0, 10);
}

export function monthGrid(first: ISODate): ISODate[][] {
  const last = addDays(shiftMonth(first, 1), -1);
  const weeks: ISODate[][] = [];
  for (let monday = weekOf(first)[0]!; monday <= last; monday = addDays(monday, 7)) weeks.push(weekOf(monday));
  return weeks;
}

export interface MinuteSpan {
  start: number;
  end: number;
}

export function freeGaps(
  hours: MinuteSpan[],
  busy: MinuteSpan[],
  { buffer = 0, notBefore = 0, minLength = 1 }: { buffer?: number; notBefore?: number; minLength?: number } = {},
): MinuteSpan[] {
  const blocked = busy.map((b) => ({ start: b.start - buffer, end: b.end + buffer })).sort((a, b) => a.start - b.start);
  const gaps: MinuteSpan[] = [];
  for (const range of [...hours].sort((a, b) => a.start - b.start)) {
    let cursor = Math.max(range.start, notBefore);
    for (const b of blocked) {
      if (b.end <= cursor || b.start >= range.end) continue;
      if (b.start > cursor) gaps.push({ start: cursor, end: b.start });
      cursor = Math.max(cursor, b.end);
    }
    if (cursor < range.end) gaps.push({ start: cursor, end: range.end });
  }
  return gaps.filter((g) => g.end - g.start >= minLength);
}

export function freeSlotCount(gaps: MinuteSpan[], length: number): number {
  return gaps.reduce((sum, g) => sum + Math.floor((g.end - g.start) / length), 0);
}

export function timeAxis(spans: MinuteSpan[], fallback: MinuteSpan = { start: 480, end: 1200 }): MinuteSpan {
  if (spans.length === 0) return fallback;
  const start = Math.min(...spans.map((s) => s.start));
  const end = Math.max(...spans.map((s) => s.end));
  return { start: Math.floor(start / 60) * 60, end: Math.ceil(end / 60) * 60 };
}
