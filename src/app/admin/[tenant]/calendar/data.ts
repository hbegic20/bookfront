import 'server-only';
import { addDays, dateRange, getDayAvailability, staffDay, zonedParts, zonedTimeToUtc, type DayAvailability, type ISODate } from '@/lib/booking';
import type { BookingStatus } from '@/lib/admin/dashboard';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getServices, getStaff, type Tenant } from '@/lib/tenant/get-tenant';

type Joined<T> = T | T[] | null;
const one = <T,>(v: Joined<T>): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

export interface DayJob {
  id: string;
  startDate: ISODate;
  days: number;
  status: BookingStatus;
  service: string;
  customer: string;
  phone: string;
}

export async function loadMonth(tenant: Tenant, from: ISODate, to: ISODate) {
  const booking = tenant.config.booking;
  if (booking.mode !== 'day_capacity') throw new Error('Tenant is not in day_capacity mode');
  const supabase = await createSupabaseServerClient();
  const [rows, closures] = await Promise.all([
    supabase
      .from('bookings')
      .select('id, start_date, days, status, services(name), customers(name, phone)')
      .eq('tenant_id', tenant.id)
      .not('start_date', 'is', null)
      .not('status', 'in', '(cancelled,no_show)')
      .gte('start_date', addDays(from, -60))
      .lte('start_date', to)
      .order('start_date'),
    supabase
      .from('closures')
      .select('date_from, date_to')
      .eq('tenant_id', tenant.id)
      .is('staff_id', null)
      .lte('date_from', to)
      .gte('date_to', addDays(from, -60)),
  ]);
  if (rows.error) throw rows.error;
  if (closures.error) throw closures.error;

  const closed = (closures.data ?? []).flatMap((c) => dateRange(c.date_from, c.date_to));
  const jobs: DayJob[] = (rows.data ?? []).map((b) => {
    const c = one(b.customers as Joined<{ name: string; phone: string }>);
    return {
      id: b.id as string,
      startDate: b.start_date as string,
      days: b.days as number,
      status: b.status as BookingStatus,
      service: one(b.services as Joined<{ name: string }>)?.name ?? '',
      customer: c?.name ?? '',
      phone: c?.phone ?? '',
    };
  });
  const days: DayAvailability[] = getDayAvailability({
    from,
    to,
    capacityPerDay: booking.capacityPerDay,
    openWeekdays: booking.openWeekdays,
    closures: closed,
    bookings: jobs,
    jobDays: 1,
    fewThreshold: booking.fewThreshold,
  });
  return { jobs, closed, days };
}

export interface SlotBooking {
  id: string;
  staffId: string | null;
  date: ISODate;
  start: number;
  end: number;
  status: BookingStatus;
  service: string;
  customer: string;
  phone: string;
}

export async function loadSlotWeek(tenant: Tenant, week: ISODate[]) {
  const booking = tenant.config.booking;
  if (booking.mode !== 'time_slots') throw new Error('Tenant is not in time_slots mode');
  const tz = tenant.config.timezone;
  const supabase = await createSupabaseServerClient();
  const [staff, services, hours, closures, rows] = await Promise.all([
    getStaff(tenant.id),
    getServices(tenant.id),
    supabase.from('working_hours').select('staff_id, weekday, opens, closes').eq('tenant_id', tenant.id),
    supabase
      .from('closures')
      .select('staff_id, date_from, date_to')
      .eq('tenant_id', tenant.id)
      .lte('date_from', week[6]!)
      .gte('date_to', week[0]!),
    supabase
      .from('bookings')
      .select('id, staff_id, starts_at, ends_at, status, services(name), customers(name, phone)')
      .eq('tenant_id', tenant.id)
      .gte('starts_at', zonedTimeToUtc(week[0]!, 0, tz).toISOString())
      .lt('starts_at', zonedTimeToUtc(addDays(week[6]!, 1), 0, tz).toISOString())
      .not('status', 'in', '(cancelled,no_show)')
      .order('starts_at'),
  ]);
  if (hours.error) throw hours.error;
  if (closures.error) throw closures.error;
  if (rows.error) throw rows.error;

  const schedule = {
    today: week[0]!,
    nowMinutes: 0,
    lastDay: week[6]!,
    stepMinutes: booking.stepMinutes,
    bufferMinutes: booking.bufferMinutes,
    minNoticeMinutes: booking.minNoticeMinutes,
    staffIds: staff.map((s) => s.id),
    hours: (hours.data ?? []).map((h) => ({ staffId: h.staff_id, weekday: h.weekday, opens: h.opens, closes: h.closes })),
    closures: (closures.data ?? []).map((c) => ({ staffId: c.staff_id, from: c.date_from, to: c.date_to })),
    busy: [],
  };

  const bookings: SlotBooking[] = (rows.data ?? []).map((b) => {
    const start = zonedParts(new Date(b.starts_at), tz);
    const end = zonedParts(new Date(b.ends_at), tz);
    const c = one(b.customers as Joined<{ name: string; phone: string }>);
    return {
      id: b.id as string,
      staffId: b.staff_id as string | null,
      date: start.date,
      start: start.minutes,
      end: end.date === start.date ? end.minutes : 1440,
      status: b.status as BookingStatus,
      service: one(b.services as Joined<{ name: string }>)?.name ?? '',
      customer: c?.name ?? '',
      phone: c?.phone ?? '',
    };
  });

  const durations = services.map((s) => s.duration_minutes).filter((d): d is number => typeof d === 'number' && d > 0);
  return {
    staff,
    bookings,
    hoursFor: (date: ISODate, staffId: string) => staffDay(schedule, date, staffId).hours,
    minLength: durations.length > 0 ? Math.min(...durations) : booking.stepMinutes,
    buffer: booking.bufferMinutes,
  };
}
