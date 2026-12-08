import 'server-only';
import { addDays, dateRange, formatMinutes, zonedParts, zonedTimeToUtc, type ISODate } from '@/lib/booking';
import { capacityWeek, weekOf, type BookingStatus, type CapacityDay } from '@/lib/admin/dashboard';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { Tenant } from '@/lib/tenant/get-tenant';

export interface DayJob {
  id: string;
  startDate: ISODate;
  days: number;
  status: BookingStatus;
  service: string;
  customer: string;
  phone: string;
}

export interface Appointment {
  id: string;
  time: string;
  status: BookingStatus;
  service: string;
  staff: string;
  customer: string;
  phone: string;
}

export interface QuoteRow {
  id: string;
  createdAt: string;
  vehicle: string;
  message: string;
  photos: number;
  customer: string;
  phone: string;
}

type Joined<T> = T | T[] | null;
const one = <T,>(v: Joined<T>): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

async function newQuotes(tenant: Tenant) {
  if (!tenant.config.features.quoteRequests) return { count: 0, rows: [] as QuoteRow[] };
  const supabase = await createSupabaseServerClient();
  const { data, count, error } = await supabase
    .from('quote_requests')
    .select('id, created_at, vehicle, message, photo_paths, customers(name, phone)', { count: 'exact' })
    .eq('tenant_id', tenant.id)
    .eq('status', 'new')
    .order('created_at', { ascending: false })
    .limit(5);
  if (error) throw error;
  return {
    count: count ?? 0,
    rows: (data ?? []).map((q) => {
      const c = one(q.customers as Joined<{ name: string; phone: string }>);
      return {
        id: q.id,
        createdAt: q.created_at,
        vehicle: q.vehicle,
        message: q.message,
        photos: q.photo_paths?.length ?? 0,
        customer: c?.name ?? '',
        phone: c?.phone ?? '',
      };
    }),
  };
}

export async function loadDayDashboard(tenant: Tenant, now: Date) {
  const booking = tenant.config.booking;
  if (booking.mode !== 'day_capacity') throw new Error('Tenant is not in day_capacity mode');
  const today = zonedParts(now, tenant.config.timezone).date;
  const week = weekOf(today);
  const supabase = await createSupabaseServerClient();

  const [usage, closures, bookings, quotes] = await Promise.all([
    supabase.rpc('get_day_usage', { p_slug: tenant.slug, p_from: week[0], p_to: week[6] }),
    supabase
      .from('closures')
      .select('date_from, date_to')
      .eq('tenant_id', tenant.id)
      .is('staff_id', null)
      .lte('date_from', week[6])
      .gte('date_to', week[0]),
    supabase
      .from('bookings')
      .select('id, start_date, days, status, services(name), customers(name, phone)')
      .eq('tenant_id', tenant.id)
      .not('start_date', 'is', null)
      .in('status', ['pending', 'confirmed', 'in_progress', 'ready'])
      .gte('start_date', addDays(today, -60))
      .lte('start_date', today)
      .order('start_date'),
    newQuotes(tenant),
  ]);
  if (usage.error) throw usage.error;
  if (closures.error) throw closures.error;
  if (bookings.error) throw bookings.error;

  const jobs: DayJob[] = (bookings.data ?? []).map((b) => {
    const c = one(b.customers as Joined<{ name: string; phone: string }>);
    return {
      id: b.id,
      startDate: b.start_date,
      days: b.days,
      status: b.status,
      service: one(b.services as Joined<{ name: string }>)?.name ?? '',
      customer: c?.name ?? '',
      phone: c?.phone ?? '',
    };
  });
  const arrivals = jobs.filter((j) => j.startDate === today && (j.status === 'pending' || j.status === 'confirmed'));
  const inWork = jobs.filter((j) => !arrivals.includes(j));
  const capacity: CapacityDay[] = capacityWeek({
    today,
    capacity: booking.capacityPerDay,
    openWeekdays: booking.openWeekdays,
    closures: (closures.data ?? []).flatMap((c) => dateRange(c.date_from < week[0]! ? week[0]! : c.date_from, c.date_to > week[6]! ? week[6]! : c.date_to)),
    usage: (usage.data ?? []) as { day: string; used: number }[],
  });

  return {
    today,
    capacityPerDay: booking.capacityPerDay,
    capacity,
    arrivals,
    inWork,
    kpi: {
      arrivingToday: arrivals.length,
      inProgress: jobs.filter((j) => j.status === 'in_progress').length,
      ready: jobs.filter((j) => j.status === 'ready').length,
      newQuotes: quotes.count,
    },
    quotes: quotes.rows,
  };
}

export async function loadSlotDashboard(tenant: Tenant, now: Date) {
  const tz = tenant.config.timezone;
  const today = zonedParts(now, tz).date;
  const week = weekOf(today);
  const supabase = await createSupabaseServerClient();

  const [todayRows, weekCount, quotes] = await Promise.all([
    supabase
      .from('bookings')
      .select('id, starts_at, status, staff(name), services(name), customers(name, phone)')
      .eq('tenant_id', tenant.id)
      .gte('starts_at', zonedTimeToUtc(today, 0, tz).toISOString())
      .lt('starts_at', zonedTimeToUtc(addDays(today, 1), 0, tz).toISOString())
      .neq('status', 'cancelled')
      .order('starts_at'),
    supabase
      .from('bookings')
      .select('id', { count: 'exact', head: true })
      .eq('tenant_id', tenant.id)
      .gte('starts_at', zonedTimeToUtc(week[0]!, 0, tz).toISOString())
      .lt('starts_at', zonedTimeToUtc(addDays(week[6]!, 1), 0, tz).toISOString())
      .neq('status', 'cancelled'),
    newQuotes(tenant),
  ]);
  if (todayRows.error) throw todayRows.error;
  if (weekCount.error) throw weekCount.error;

  const appointments: Appointment[] = (todayRows.data ?? []).map((b) => {
    const c = one(b.customers as Joined<{ name: string; phone: string }>);
    return {
      id: b.id,
      time: formatMinutes(zonedParts(new Date(b.starts_at), tz).minutes),
      status: b.status,
      service: one(b.services as Joined<{ name: string }>)?.name ?? '',
      staff: one(b.staff as Joined<{ name: string }>)?.name ?? '',
      customer: c?.name ?? '',
      phone: c?.phone ?? '',
    };
  });

  return {
    today,
    appointments,
    kpi: { appointmentsToday: appointments.length, appointmentsWeek: weekCount.count ?? 0, newQuotes: quotes.count },
    quotes: quotes.rows,
  };
}
