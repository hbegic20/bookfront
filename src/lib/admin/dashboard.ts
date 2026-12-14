import { addDays, weekday, type ISODate } from '../booking/dates';
import { makeIsOpen } from '../booking/day-capacity';

export function weekOf(today: ISODate): ISODate[] {
  const monday = addDays(today, -((weekday(today) + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

export type CapacityState = 'free' | 'busy' | 'full' | 'closed';

export interface CapacityDay {
  date: ISODate;
  used: number;
  state: CapacityState;
}

export function capacityWeek(input: {
  today: ISODate;
  capacity: number;
  openWeekdays: number[];
  closures?: ISODate[];
  usage: { day: ISODate; used: number }[];
}): CapacityDay[] {
  const isOpen = makeIsOpen(input.openWeekdays, input.closures);
  const used = new Map(input.usage.map((u) => [u.day, u.used]));
  return weekOf(input.today)
    .filter((date) => input.openWeekdays.includes(weekday(date)))
    .map((date) => {
      const u = used.get(date) ?? 0;
      const state: CapacityState = !isOpen(date) ? 'closed' : u >= input.capacity ? 'full' : u > 0 ? 'busy' : 'free';
      return { date, used: u, state };
    });
}

export const BOOKING_STATUSES = [
  'pending',
  'confirmed',
  'waiting_material',
  'in_progress',
  'ready',
  'completed',
  'cancelled',
  'no_show',
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];
export type StatusLabel = BookingStatus | 'arrivingToday';
export type StatusTone = 'today' | 'progress' | 'done' | 'waiting';

export function statusLabel(status: BookingStatus, startDate: ISODate | null, today: ISODate): StatusLabel {
  if ((status === 'pending' || status === 'confirmed') && startDate === today) return 'arrivingToday';
  return status;
}

export function statusTone(label: StatusLabel): StatusTone {
  if (label === 'arrivingToday' || label === 'confirmed') return 'today';
  if (label === 'in_progress') return 'progress';
  if (label === 'ready') return 'done';
  return 'waiting';
}
