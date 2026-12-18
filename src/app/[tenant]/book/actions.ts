'use server';

import { after } from 'next/server';
import { createSupabaseAdminClient as server } from '@/lib/supabase/admin';
import { createSupabaseAnonClient as anon } from '@/lib/supabase/anon';
import { z } from 'zod';
import { ISO_DATE_RE } from '@/lib/booking/dates';
import { isAllowedPhotoType, MAX_PHOTOS, quotePhotoPath } from '@/lib/quote/photos';
import { newBookingNotification, newQuoteNotification, type PushPayload } from '@/lib/pwa/notifications';
import { sendPushToTenant } from '@/lib/pwa/push';
import { allowPublicRequest } from '@/lib/spam/guard';
import { isHoneypotFilled, type PublicRequestKind } from '@/lib/spam/limits';
import { getTenant, type Tenant } from '@/lib/tenant/get-tenant';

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
  'too_many_requests',
];

function errorKey(message: string | undefined): string {
  const code = (message ?? '').split(':')[0]!.trim();
  return KNOWN_ERRORS.includes(code) ? code : 'generic';
}

function notifyOwners(slug: string, payload: (tenant: Tenant) => Promise<PushPayload>) {
  after(async () => {
    try {
      const tenant = await getTenant(slug);
      if (tenant) await sendPushToTenant(tenant.id, tenant.slug, await payload(tenant));
    } catch (err) {
      console.error('Push to owners failed', err);
    }
  });
}

const customer = {
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(6).max(30),
  email: z.string().trim().email().optional().or(z.literal('')),
  note: z.string().max(1000).optional(),
  website: z.string().max(200).optional(),
};

async function screen(kind: PublicRequestKind, v: { slug: string; website?: string }): Promise<string | null> {
  if (isHoneypotFilled(v.website)) return 'generic';
  return (await allowPublicRequest(kind, v.slug)) ? null : 'too_many_requests';
}

function customerArgs(v: { name: string; phone: string; email?: string; note?: string }) {
  return { p_name: v.name, p_phone: v.phone, p_email: v.email || null, p_note: v.note ?? '' };
}

const dayInput = z.object({
  slug: z.string(),
  serviceId: z.string().uuid(),
  startDate: z.string().regex(ISO_DATE_RE),
  ...customer,
});

export async function createDayBookingAction(input: z.infer<typeof dayInput>): Promise<BookingResult> {
  const parsed = dayInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'generic' };
  const v = parsed.data;
  const blocked = await screen('booking', v);
  if (blocked) return { ok: false, error: blocked };

  const db = server();
  const { data, error } = await db
    .rpc('create_day_booking', {
      p_slug: v.slug,
      p_service_id: v.serviceId,
      p_start_date: v.startDate,
      ...customerArgs(v),
    })
    .single<{ booking_id: string; public_token: string }>();
  if (error || !data) return { ok: false, error: errorKey(error?.message) };

  notifyOwners(v.slug, async (tenant) => {
    const { data: service } = await db.from('services').select('name, duration_days').eq('id', v.serviceId).single();
    return newBookingNotification({
      mode: 'day_capacity',
      slug: tenant.slug,
      customerName: v.name,
      serviceName: service?.name ?? '',
      startDate: v.startDate,
      days: service?.duration_days ?? 1,
      timezone: tenant.config.timezone,
      locale: tenant.config.defaultLocale,
      bookingId: data.booking_id,
    });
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
  const blocked = await screen('booking', v);
  if (blocked) return { ok: false, error: blocked };

  const db = server();
  const { data, error } = await db
    .rpc('create_slot_booking', {
      p_slug: v.slug,
      p_service_id: v.serviceId,
      p_staff_id: v.staffId,
      p_starts_at: v.startsAt,
      ...customerArgs(v),
    })
    .single<{ booking_id: string; public_token: string }>();
  if (error || !data) return { ok: false, error: errorKey(error?.message) };

  notifyOwners(v.slug, async (tenant) => {
    const [{ data: service }, { data: staff }] = await Promise.all([
      db.from('services').select('name').eq('id', v.serviceId).single(),
      db.from('staff').select('name').eq('id', v.staffId).single(),
    ]);
    return newBookingNotification({
      mode: 'time_slots',
      slug: tenant.slug,
      customerName: v.name,
      serviceName: service?.name ?? '',
      startsAt: new Date(v.startsAt),
      staffName: staff?.name ?? '',
      timezone: tenant.config.timezone,
      locale: tenant.config.defaultLocale,
      bookingId: data.booking_id,
    });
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
  const blocked = await screen('quote', v);
  if (blocked) return { ok: false, error: blocked };

  const { data, error } = await server().rpc('create_quote_request', {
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

  notifyOwners(v.slug, async (tenant) =>
    newQuoteNotification({
      slug: tenant.slug,
      customerName: v.name,
      vehicle: v.vehicle,
      photoCount: v.photoPaths.length,
      locale: tenant.config.defaultLocale,
      quoteId,
    }),
  );

  return { ok: true, quoteId };
}

const photoUploadsInput = z.object({
  slug: z.string(),
  photos: z
    .array(z.object({ id: z.string().uuid(), type: z.string().refine(isAllowedPhotoType) }))
    .min(1)
    .max(MAX_PHOTOS),
});

export type PhotoUpload = { id: string; path: string; token: string };

export async function createQuotePhotoUploadsAction(
  input: z.infer<typeof photoUploadsInput>,
): Promise<{ ok: true; uploads: PhotoUpload[] } | { ok: false; error: string }> {
  const parsed = photoUploadsInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'photo_upload' };
  const v = parsed.data;
  const tenant = await getTenant(v.slug);
  if (!tenant) return { ok: false, error: 'photo_upload' };
  if (!tenant.config.features.quoteRequests) return { ok: false, error: 'quotes_disabled' };
  const blocked = await screen('upload', v);
  if (blocked) return { ok: false, error: blocked };

  const bucket = server().storage.from('quote-photos');
  const uploads: PhotoUpload[] = [];
  for (const photo of v.photos) {
    const path = quotePhotoPath(tenant.id, photo.id, photo.type);
    const { data, error } = await bucket.createSignedUploadUrl(path);
    if (error || !data) return { ok: false, error: 'photo_upload' };
    uploads.push({ id: photo.id, path: data.path, token: data.token });
  }
  return { ok: true, uploads };
}

const fromQuoteInput = z.object({
  slug: z.string(),
  token: z.string().uuid(),
  startDate: z.string().regex(ISO_DATE_RE),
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

  notifyOwners(v.slug, async (tenant) => {
    const { data: offer } = await db
      .rpc('get_quote_offer', { p_token: v.token })
      .single<{ service_name: string; quoted_days: number; customer_name: string }>();
    return newBookingNotification({
      mode: 'day_capacity',
      slug: tenant.slug,
      customerName: offer?.customer_name ?? '',
      serviceName: offer?.service_name ?? '',
      startDate: v.startDate,
      days: offer?.quoted_days ?? 1,
      timezone: tenant.config.timezone,
      locale: tenant.config.defaultLocale,
      bookingId: data.booking_id,
    });
  });

  return { ok: true, bookingId: data.booking_id, publicToken: data.booking_token };
}
