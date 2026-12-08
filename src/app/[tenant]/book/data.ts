import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { addDays, dateRange, toMinutes, zonedParts, zonedTimeToUtc, type DayModeData, type SlotModeData } from '@/lib/booking';
import type { Tenant } from '@/lib/tenant/get-tenant';

function anon() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
}

async function closuresFrom(tenantId: string, today: string) {
  const { data, error } = await anon()
    .from('closures')
    .select('staff_id, date_from, date_to')
    .eq('tenant_id', tenantId)
    .gte('date_to', today);
  if (error) throw error;
  return (data ?? []) as { staff_id: string | null; date_from: string; date_to: string }[];
}

export async function loadDayModeData(tenant: Tenant, now: Date): Promise<DayModeData> {
  const booking = tenant.config.booking;
  if (booking.mode !== 'day_capacity') throw new Error('Tenant is not in day_capacity mode');
  const local = zonedParts(now, tenant.config.timezone);
  const lastDay = addDays(local.date, booking.maxDaysAhead);
  const today = local.minutes >= toMinutes(booking.dropOffTime) ? addDays(local.date, 1) : local.date;
  const horizon = addDays(lastDay, 60);

  const [usage, closures] = await Promise.all([
    anon().rpc('get_day_usage', { p_slug: tenant.slug, p_from: today, p_to: horizon }),
    closuresFrom(tenant.id, today),
  ]);
  if (usage.error) throw usage.error;

  return {
    today,
    lastDay,
    capacityPerDay: booking.capacityPerDay,
    openWeekdays: booking.openWeekdays,
    fewThreshold: booking.fewThreshold,
    closures: closures
      .filter((c) => c.staff_id === null)
      .flatMap((c) => dateRange(c.date_from < today ? today : c.date_from, c.date_to > horizon ? horizon : c.date_to)),
    usage: ((usage.data ?? []) as { day: string; used: number }[]).map((u) => ({ day: u.day, used: u.used })),
  };
}

export async function loadSlotModeData(tenant: Tenant, staffIds: string[], now: Date): Promise<SlotModeData> {
  const booking = tenant.config.booking;
  if (booking.mode !== 'time_slots') throw new Error('Tenant is not in time_slots mode');
  const tz = tenant.config.timezone;
  const { date: today, minutes } = zonedParts(now, tz);
  const nowMinutes = minutes + 1;
  const lastDay = addDays(today, booking.maxDaysAhead);

  const [hours, closures, busy] = await Promise.all([
    anon().from('working_hours').select('staff_id, weekday, opens, closes').eq('tenant_id', tenant.id),
    closuresFrom(tenant.id, today),
    anon().rpc('get_busy_slots', {
      p_slug: tenant.slug,
      p_from: zonedTimeToUtc(today, 0, tz).toISOString(),
      p_to: zonedTimeToUtc(addDays(lastDay, 1), 0, tz).toISOString(),
    }),
  ]);
  if (hours.error) throw hours.error;
  if (busy.error) throw busy.error;

  return {
    today,
    nowMinutes,
    lastDay,
    stepMinutes: booking.stepMinutes,
    bufferMinutes: booking.bufferMinutes,
    minNoticeMinutes: booking.minNoticeMinutes,
    staffIds,
    hours: (hours.data ?? []).map((h) => ({ staffId: h.staff_id, weekday: h.weekday, opens: h.opens, closes: h.closes })),
    closures: closures.map((c) => ({ staffId: c.staff_id, from: c.date_from, to: c.date_to })),
    busy: ((busy.data ?? []) as { staff_id: string; starts_at: string; ends_at: string }[]).map((b) => {
      const start = zonedParts(new Date(b.starts_at), tz);
      const end = zonedParts(new Date(b.ends_at), tz);
      return { staffId: b.staff_id, date: start.date, start: start.minutes, end: end.date === start.date ? end.minutes : 1440 };
    }),
  };
}
