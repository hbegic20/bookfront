import { addDays, dateRange, toMinutes, weekday, type ISODate } from './dates';
import { getDayAvailability, type DayAvailability } from './day-capacity';
import { getTimeSlots, type BusyBlock, type Slot, type StaffDay } from './time-slots';

export interface DayUsage {
  day: ISODate;
  used: number;
}

export interface DayModeData {
  today: ISODate;
  lastDay: ISODate;
  capacityPerDay: number;
  openWeekdays: number[];
  fewThreshold: number;
  closures: ISODate[];
  usage: DayUsage[];
}

export function dayOptions(data: DayModeData, jobDays: number): DayAvailability[] {
  return getDayAvailability({
    from: data.today,
    to: data.lastDay,
    capacityPerDay: data.capacityPerDay,
    openWeekdays: data.openWeekdays,
    closures: data.closures,
    fewThreshold: data.fewThreshold,
    jobDays,
    bookings: data.usage.flatMap((u) => Array.from({ length: u.used }, () => ({ startDate: u.day, days: 1 }))),
  }).filter((d) => d.status !== 'closed');
}

export interface HoursRow {
  staffId: string | null;
  weekday: number;
  opens: string;
  closes: string;
}

export interface ClosureRange {
  staffId: string | null;
  from: ISODate;
  to: ISODate;
}

export interface LocalBusy {
  staffId: string;
  date: ISODate;
  start: number;
  end: number;
}

export interface SlotModeData {
  today: ISODate;
  nowMinutes: number;
  lastDay: ISODate;
  stepMinutes: number;
  bufferMinutes: number;
  minNoticeMinutes: number;
  staffIds: string[];
  hours: HoursRow[];
  closures: ClosureRange[];
  busy: LocalBusy[];
}

function closedFor(data: SlotModeData, date: ISODate, staffId: string): boolean {
  return data.closures.some((c) => (c.staffId === null || c.staffId === staffId) && date >= c.from && date <= c.to);
}

export function staffDay(data: SlotModeData, date: ISODate, staffId: string): StaffDay {
  if (closedFor(data, date, staffId)) return { id: staffId, hours: [] };
  const own = data.hours.filter((h) => h.staffId === staffId);
  const rows = own.length > 0 ? own : data.hours.filter((h) => h.staffId === null);
  const dow = weekday(date);
  return {
    id: staffId,
    hours: rows
      .filter((h) => h.weekday === dow)
      .map((h) => ({ start: toMinutes(h.opens.slice(0, 5)), end: toMinutes(h.closes.slice(0, 5)) })),
  };
}

export function busyOn(data: SlotModeData, date: ISODate): BusyBlock[] {
  return data.busy.filter((b) => b.date === date).map(({ staffId, start, end }) => ({ staffId, start, end }));
}

export function slotsForDay(data: SlotModeData, date: ISODate, durationMinutes: number, staffId: string): Slot[] {
  if (date < data.today || date > data.lastDay) return [];
  const notice = data.nowMinutes + data.minNoticeMinutes;
  const earliestStart = date === data.today ? notice : date === addDays(data.today, 1) && notice >= 1440 ? notice - 1440 : 0;
  return getTimeSlots({
    staff: data.staffIds.map((id) => staffDay(data, date, id)),
    busy: busyOn(data, date),
    durationMinutes,
    stepMinutes: data.stepMinutes,
    bufferMinutes: data.bufferMinutes,
    earliestStart,
    staffId,
  });
}

export function slotDays(data: SlotModeData, staffId: string): ISODate[] {
  const ids = staffId === 'any' ? data.staffIds : [staffId];
  return dateRange(data.today, data.lastDay).filter((date) => ids.some((id) => staffDay(data, date, id).hours.length > 0));
}
