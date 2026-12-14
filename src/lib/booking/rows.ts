import { dateRange, type ISODate } from './dates';
import type { ClosureRange, HoursRow } from './flow';

export interface ClosureRow {
  staff_id: string | null;
  date_from: ISODate;
  date_to: ISODate;
}

export interface WorkingHoursDbRow {
  staff_id: string | null;
  weekday: number;
  opens: string;
  closes: string;
}

export function closureDates(rows: Pick<ClosureRow, 'date_from' | 'date_to'>[], from?: ISODate, to?: ISODate): ISODate[] {
  return rows.flatMap((c) =>
    dateRange(from && c.date_from < from ? from : c.date_from, to && c.date_to > to ? to : c.date_to),
  );
}

export function toHoursRows(rows: WorkingHoursDbRow[]): HoursRow[] {
  return rows.map((h) => ({ staffId: h.staff_id, weekday: h.weekday, opens: h.opens, closes: h.closes }));
}

export function toClosureRanges(rows: ClosureRow[]): ClosureRange[] {
  return rows.map((c) => ({ staffId: c.staff_id, from: c.date_from, to: c.date_to }));
}
