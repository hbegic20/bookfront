import 'server-only';
import {
  addDays,
  closureDates,
  getDayAvailability,
  localSpan,
  staffDay,
  toClosureRanges,
  toHoursRows,
  utcDayRange,
  type DayAvailability,
  type ISODate,
} from '@/lib/booking';
import type { BookingStatus } from '@/lib/admin/dashboard';
import { customerOf, nameOf, toDayJob, type DayJob } from '@/lib/admin/rows';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getServices, getStaff, type Tenant } from '@/lib/tenant/get-tenant';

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

  const closed = closureDates(closures.data ?? []);
  const jobs: DayJob[] = (rows.data ?? []).map(toDayJob);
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
  const range = utcDayRange(week[0]!, week[6]!, tenant.config.timezone);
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
      .gte('starts_at', range.from)
      .lt('starts_at', range.to)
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
    hours: toHoursRows(hours.data ?? []),
    closures: toClosureRanges(closures.data ?? []),
    busy: [],
  };

  const bookings: SlotBooking[] = (rows.data ?? []).map((b) => {
    const c = customerOf(b.customers);
    return {
      id: b.id,
      staffId: b.staff_id,
      ...localSpan(b.starts_at, b.ends_at, tenant.config.timezone),
      status: b.status,
      service: nameOf(b.services),
      customer: c.name,
      phone: c.phone,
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
