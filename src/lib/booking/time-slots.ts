import { formatMinutes } from './dates';

/**
 * Time-slot booking (e.g. barber shop).
 *
 * Works on ONE date at a time. All times are minutes since midnight in the
 * tenant's timezone. Working hours are a list of ranges per staff member, so a
 * lunch break is simply two ranges: 09:00–13:00 and 14:00–20:00.
 *
 * The database has an exclusion constraint on (staff_id, time range), so even if
 * two people pick the same slot at the same moment, only one booking succeeds.
 */

export interface MinuteRange {
  start: number;
  end: number;
}

export interface StaffDay {
  id: string;
  /** Working ranges for this date (already resolved from weekday rules and closures). */
  hours: MinuteRange[];
}

export interface BusyBlock extends MinuteRange {
  staffId: string;
}

export interface TimeSlotsInput {
  staff: StaffDay[];
  busy: BusyBlock[];
  durationMinutes: number;
  /** Grid for start times, e.g. 15 or 30. */
  stepMinutes: number;
  /** Required gap before and after other appointments (cleanup). Default 0. */
  bufferMinutes?: number;
  /** No slot may start before this (e.g. now + 60 min when the date is today). */
  earliestStart?: number;
  /** A specific staff id, or "any" / undefined for anyone. */
  staffId?: string;
}

export interface Slot {
  start: number;
  label: string;
  /** Staff who are free for this whole slot. */
  staffIds: string[];
}

export function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function isStaffFree(
  staff: StaffDay,
  busy: BusyBlock[],
  start: number,
  duration: number,
  buffer = 0,
): boolean {
  const end = start + duration;
  const insideHours = staff.hours.some((h) => start >= h.start && end <= h.end);
  if (!insideHours) return false;
  return !busy.some(
    (b) => b.staffId === staff.id && overlaps(start - buffer, end + buffer, b.start, b.end),
  );
}

export function getTimeSlots(input: TimeSlotsInput): Slot[] {
  const { durationMinutes: duration, stepMinutes: step } = input;
  if (duration < 1) throw new Error('durationMinutes must be at least 1');
  if (step < 1) throw new Error('stepMinutes must be at least 1');
  const buffer = input.bufferMinutes ?? 0;
  const earliest = input.earliestStart ?? 0;

  const staff =
    input.staffId && input.staffId !== 'any'
      ? input.staff.filter((s) => s.id === input.staffId)
      : input.staff;

  const byStart = new Map<number, string[]>();
  for (const person of staff) {
    for (const range of person.hours) {
      const first = Math.max(Math.ceil(range.start / step) * step, Math.ceil(earliest / step) * step);
      for (let t = first; t + duration <= range.end; t += step) {
        if (t < range.start) continue;
        if (isStaffFree(person, input.busy, t, duration, buffer)) {
          const list = byStart.get(t) ?? [];
          if (!list.includes(person.id)) list.push(person.id);
          byStart.set(t, list);
        }
      }
    }
  }

  return [...byStart.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([start, staffIds]) => ({ start, label: formatMinutes(start), staffIds }));
}

/**
 * For "any staff": pick who gets the booking. Spreads work evenly by choosing the
 * person with the fewest booked minutes that day; ties go to list order.
 */
export function pickStaffForAny(slot: Slot, busy: BusyBlock[]): string | undefined {
  const load = (id: string) =>
    busy.filter((b) => b.staffId === id).reduce((sum, b) => sum + (b.end - b.start), 0);
  return [...slot.staffIds].sort((a, b) => load(a) - load(b))[0];
}
