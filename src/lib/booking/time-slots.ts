import { formatMinutes } from './dates';

export interface MinuteRange {
  start: number;
  end: number;
}

export interface StaffDay {
  id: string;
  hours: MinuteRange[];
}

export interface BusyBlock extends MinuteRange {
  staffId: string;
}

export interface TimeSlotsInput {
  staff: StaffDay[];
  busy: BusyBlock[];
  durationMinutes: number;
  stepMinutes: number;
  bufferMinutes?: number;
  earliestStart?: number;
  staffId?: string;
}

export interface Slot {
  start: number;
  label: string;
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

export function pickStaffForAny(slot: Slot, busy: BusyBlock[]): string | undefined {
  const load = (id: string) =>
    busy.filter((b) => b.staffId === id).reduce((sum, b) => sum + (b.end - b.start), 0);
  return [...slot.staffIds].sort((a, b) => load(a) - load(b))[0];
}
