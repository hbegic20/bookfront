import 'server-only';
import { createSupabaseAnonClient as anon } from '@/lib/supabase/anon';
import {
  addDays,
  closureDates,
  localSpan,
  toClosureRanges,
  toHoursRows,
  toMinutes,
  utcDayRange,
  zonedParts,
  type ClosureRow,
  type DayModeData,
  type SlotModeData,
} from '@/lib/booking';
import type { Tenant } from '@/lib/tenant/get-tenant';

async function closuresFrom(tenantId: string, today: string) {
  const { data, error } = await anon()
    .from('closures')
    .select('staff_id, date_from, date_to')
    .eq('tenant_id', tenantId)
    .gte('date_to', today);
  if (error) throw error;
  return (data ?? []) as ClosureRow[];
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
    closures: closureDates(closures.filter((c) => c.staff_id === null), today, horizon),
    usage: (usage.data ?? []) as { day: string; used: number }[],
  };
}

export async function loadSlotModeData(tenant: Tenant, staffIds: string[], now: Date): Promise<SlotModeData> {
  const booking = tenant.config.booking;
  if (booking.mode !== 'time_slots') throw new Error('Tenant is not in time_slots mode');
  const tz = tenant.config.timezone;
  const { date: today, minutes } = zonedParts(now, tz);
  const nowMinutes = minutes + 1;
  const lastDay = addDays(today, booking.maxDaysAhead);
  const range = utcDayRange(today, lastDay, tz);

  const [hours, closures, busy] = await Promise.all([
    anon().from('working_hours').select('staff_id, weekday, opens, closes').eq('tenant_id', tenant.id),
    closuresFrom(tenant.id, today),
    anon().rpc('get_busy_slots', {
      p_slug: tenant.slug,
      p_from: range.from,
      p_to: range.to,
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
    hours: toHoursRows(hours.data ?? []),
    closures: toClosureRanges(closures),
    busy: ((busy.data ?? []) as { staff_id: string; starts_at: string; ends_at: string }[]).map((b) => ({
      staffId: b.staff_id,
      ...localSpan(b.starts_at, b.ends_at, tz),
    })),
  };
}
