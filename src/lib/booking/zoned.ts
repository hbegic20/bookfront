import { addDays, type ISODate } from './dates';

export interface ZonedParts {
  date: ISODate;
  minutes: number;
}

function partsFormatter(timeZone: string) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
}

export function zonedParts(instant: Date, timeZone: string): ZonedParts {
  const p = Object.fromEntries(partsFormatter(timeZone).formatToParts(instant).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, minutes: Number(p.hour) * 60 + Number(p.minute) };
}

function offsetMinutes(instant: Date, timeZone: string): number {
  const { date, minutes } = zonedParts(instant, timeZone);
  const asUtc = Date.parse(`${date}T00:00:00Z`) + minutes * 60_000;
  return Math.round((asUtc - Math.floor(instant.getTime() / 60_000) * 60_000) / 60_000);
}

export function zonedTimeToUtc(date: ISODate, minutes: number, timeZone: string): Date {
  const wallClock = Date.parse(`${date}T00:00:00Z`) + minutes * 60_000;
  let guess = wallClock - offsetMinutes(new Date(wallClock), timeZone) * 60_000;
  const corrected = wallClock - offsetMinutes(new Date(guess), timeZone) * 60_000;
  if (corrected !== guess) guess = corrected;
  return new Date(guess);
}

export function localSpan(startsAt: string, endsAt: string, timeZone: string): { date: ISODate; start: number; end: number } {
  const start = zonedParts(new Date(startsAt), timeZone);
  const end = zonedParts(new Date(endsAt), timeZone);
  return { date: start.date, start: start.minutes, end: end.date === start.date ? end.minutes : 1440 };
}

export function utcDayRange(from: ISODate, to: ISODate, timeZone: string): { from: string; to: string } {
  return {
    from: zonedTimeToUtc(from, 0, timeZone).toISOString(),
    to: zonedTimeToUtc(addDays(to, 1), 0, timeZone).toISOString(),
  };
}
