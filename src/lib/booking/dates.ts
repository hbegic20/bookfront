/** Calendar date without time, e.g. "2026-12-08". Always in the tenant's timezone. */
export type ISODate = string;

const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;

function toUTC(date: ISODate): Date {
  if (!ISO_RE.test(date)) throw new Error(`Invalid ISO date: ${date}`);
  const d = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) throw new Error(`Invalid ISO date: ${date}`);
  return d;
}

export function addDays(date: ISODate, days: number): ISODate {
  const d = toUTC(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** 0 = Sunday … 6 = Saturday (same as JS getDay and Postgres extract(dow)). */
export function weekday(date: ISODate): number {
  return toUTC(date).getUTCDay();
}

/** Inclusive list of dates from `from` to `to`. */
export function dateRange(from: ISODate, to: ISODate): ISODate[] {
  const out: ISODate[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    out.push(d);
    if (out.length > 400) throw new Error('Date range too long (max 400 days)');
  }
  return out;
}

/** "09:30" → 570 */
export function toMinutes(hhmm: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  if (!m) throw new Error(`Invalid time: ${hhmm}`);
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 24 || min > 59) throw new Error(`Invalid time: ${hhmm}`);
  return h * 60 + min;
}

/** 570 → "09:30" */
export function formatMinutes(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
