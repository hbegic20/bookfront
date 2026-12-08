'use server';

import { after } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { newBookingNotification, newQuoteNotification } from '@/lib/pwa/notifications';
import { sendPushToTenant } from '@/lib/pwa/push';
import { getTenant } from '@/lib/tenant/get-tenant';

export type BookingResult =
  | { ok: true; bookingId: string; publicToken: string }
  | { ok: false; error: string };

const KNOWN_ERRORS = [
  'day_full',
  'day_closed',
  'slot_taken',
  'outside_working_hours',
  'too_late',
  'date_out_of_range',
  'invalid_name',
  'invalid_phone',
  'quotes_disabled',
  'invalid_photo_path',
  'too_many_photos',
  'quote_not_found',
  'quote_not_open',
  'invalid_days',
];

function errorKey(message: string | undefined): string {
  const code = (message ?? '').split(':')[0]!.trim();
  return KNOWN_ERRORS.includes(code) ? code : 'generic';
}

function anon() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
}

const customer = {
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(6).max(30),
  email: z.string().trim().email().optional().or(z.literal('')),
  note: z.string().max(1000).optional(),
};

const dayInput = z.object({
  slug: z.string(),
  serviceId: z.string().uuid(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  ...customer,
});

export async function createDayBookingAction(input: z.infer<typeof dayInput>): Promise<BookingResult> {
  const parsed = dayInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'generic' };
  const v = parsed.data;

  const db = anon();
  const { data, error } = await db
    .rpc('create_day_booking', {
      p_slug: v.slug,
      p_service_id: v.serviceId,
      p_start_date: v.startDate,
      p_name: v.name,
      p_phone: v.phone,
      p_email: v.email || null,
      p_note: v.note ?? '',
    })
    .single<{ booking_id: string; public_token: string }>();
  if (error || !data) return { ok: false, error: errorKey(error?.message) };

  after(async () => {
    const tenant = await getTenant(v.slug);
    if (!tenant) return;
    const { data: service } = await db.from('services').select('name, duration_days').eq('id', v.serviceId).single();
    await sendPushToTenant(
      tenant.id,
      tenant.slug,
      newBookingNotification({
        mode: 'day_capacity',
        slug: tenant.slug,
        customerName: v.name,
        serviceName: service?.name ?? '',
        startDate: v.startDate,
        days: service?.duration_days ?? 1,
        timezone: tenant.config.timezone,
        locale: tenant.config.defaultLocale,
        bookingId: data.booking_id,
      }),
    ).catch((err) => console.error('Push after booking failed', err));
  });

  return { ok: true, bookingId: data.booking_id, publicToken: data.public_token };
}

const slotInput = z.object({
  slug: z.string(),
  serviceId: z.string().uuid(),
  staffId: z.string().uuid(),
  startsAt: z.string().datetime({ offset: true }),
  ...customer,
});

export async function createSlotBookingAction(input: z.infer<typeof slotInput>): Promise<BookingResult> {
  const parsed = slotInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'generic' };
  const v = parsed.data;

  const db = anon();
  const { data, error } = await db
    .rpc('create_slot_booking', {
      p_slug: v.slug,
      p_service_id: v.serviceId,
      p_staff_id: v.staffId,
      p_starts_at: v.startsAt,
      p_name: v.name,
      p_phone: v.phone,
      p_email: v.email || null,
      p_note: v.note ?? '',
    })
    .single<{ booking_id: string; public_token: string }>();
  if (error || !data) return { ok: false, error: errorKey(error?.message) };

  after(async () => {
    const tenant = await getTenant(v.slug);
    if (!tenant) return;
    const [{ data: service }, { data: staff }] = await Promise.all([
      db.from('services').select('name').eq('id', v.serviceId).single(),
      db.from('staff').select('name').eq('id', v.staffId).single(),
    ]);
    await sendPushToTenant(
      tenant.id,
      tenant.slug,
      newBookingNotification({
        mode: 'time_slots',
        slug: tenant.slug,
        customerName: v.name,
        serviceName: service?.name ?? '',
        startsAt: new Date(v.startsAt),
        staffName: staff?.name ?? '',
        timezone: tenant.config.timezone,
        locale: tenant.config.defaultLocale,
        bookingId: data.booking_id,
      }),
    ).catch((err) => console.error('Push after booking failed', err));
  });

  return { ok: true, bookingId: data.booking_id, publicToken: data.public_token };
}

const quoteInput = z.object({
  slug: z.string(),
  vehicle: z.string().max(200).default(''),
  message: z.string().max(2000).default(''),
  photoPaths: z.array(z.string()).max(5).default([]),
  ...customer,
});

export async function createQuoteRequestAction(
  input: z.input<typeof quoteInput>,
): Promise<{ ok: true; quoteId: string } | { ok: false; error: string }> {
  const parsed = quoteInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'generic' };
  const v = parsed.data;

  const { data, error } = await anon().rpc('create_quote_request', {
    p_slug: v.slug,
    p_name: v.name,
    p_phone: v.phone,
    p_email: v.email || null,
    p_vehicle: v.vehicle,
    p_message: v.message,
    p_photo_paths: v.photoPaths,
  });
  if (error || !data) return { ok: false, error: errorKey(error?.message) };
  const quoteId = data as string;

  after(async () => {
    const tenant = await getTenant(v.slug);
    if (!tenant) return;
    await sendPushToTenant(
      tenant.id,
      tenant.slug,
      newQuoteNotification({
        slug: tenant.slug,
        customerName: v.name,
        vehicle: v.vehicle,
        photoCount: v.photoPaths.length,
        locale: tenant.config.defaultLocale,
        quoteId,
      }),
    ).catch((err) => console.error('Push after quote failed', err));
  });

  return { ok: true, quoteId };
}

const fromQuoteInput = z.object({
  slug: z.string(),
  token: z.string().uuid(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export async function createBookingFromQuoteAction(input: z.infer<typeof fromQuoteInput>): Promise<BookingResult> {
  const parsed = fromQuoteInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'generic' };
  const v = parsed.data;

  const db = anon();
  const { data, error } = await db
    .rpc('create_day_booking_from_quote', { p_token: v.token, p_start_date: v.startDate })
    .single<{ booking_id: string; booking_token: string }>();
  if (error || !data) return { ok: false, error: errorKey(error?.message) };

  after(async () => {
    const tenant = await getTenant(v.slug);
    if (!tenant) return;
    const { data: offer } = await db
      .rpc('get_quote_offer', { p_token: v.token })
      .single<{ service_name: string; quoted_days: number; customer_name: string }>();
    await sendPushToTenant(
      tenant.id,
      tenant.slug,
      newBookingNotification({
        mode: 'day_capacity',
        slug: tenant.slug,
        customerName: offer?.customer_name ?? '',
        serviceName: offer?.service_name ?? '',
        startDate: v.startDate,
        days: offer?.quoted_days ?? 1,
        timezone: tenant.config.timezone,
        locale: tenant.config.defaultLocale,
        bookingId: data.booking_id,
      }),
    ).catch((err) => console.error('Push after quote booking failed', err));
  });

  return { ok: true, bookingId: data.booking_id, publicToken: data.booking_token };
}
