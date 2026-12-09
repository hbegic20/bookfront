'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { isBookingStatus, statusOptions } from '@/lib/admin/calendar';
import { readPrice } from '@/lib/admin/price';
import { parsePrice } from '@/lib/quote/price';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getTenant } from '@/lib/tenant/get-tenant';

const target = z.object({ slug: z.string().min(1).max(40), id: z.string().uuid() });

export async function updateBookingStatus(form: FormData): Promise<void> {
  const parsed = target.safeParse({ slug: form.get('slug'), id: form.get('id') });
  const status = String(form.get('status') ?? '');
  if (!parsed.success || !isBookingStatus(status)) return;
  const { slug, id } = parsed.data;
  const tenant = await getTenant(slug);
  if (!tenant || !statusOptions(tenant.config.booking.mode).includes(status)) return;

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from('bookings').update({ status }).eq('id', id).eq('tenant_id', tenant.id);
  revalidatePath(`/admin/${slug}`, 'layout');
  if (error) redirect(`/admin/${slug}/bookings/${id}?error=${error.code === '23P01' ? 'slot_taken' : 'generic'}`);
}

export async function saveInternalNote(form: FormData): Promise<void> {
  const parsed = target.safeParse({ slug: form.get('slug'), id: form.get('id') });
  if (!parsed.success) return;
  const { slug, id } = parsed.data;
  const tenant = await getTenant(slug);
  if (!tenant) return;
  const note = String(form.get('note') ?? '').slice(0, 2000);

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from('bookings').update({ internal_note: note }).eq('id', id).eq('tenant_id', tenant.id);
  revalidatePath(`/admin/${slug}`, 'layout');
  redirect(`/admin/${slug}/bookings/${id}?${error ? 'error=generic' : 'saved=1'}`);
}

export async function decideRequest(form: FormData): Promise<void> {
  const parsed = target.safeParse({ slug: form.get('slug'), id: form.get('id') });
  const decision = String(form.get('decision') ?? '');
  if (!parsed.success || (decision !== 'confirm' && decision !== 'decline')) return;
  const { slug, id } = parsed.data;
  const tenant = await getTenant(slug);
  if (!tenant) return;
  const page = `/admin/${slug}/bookings/${id}`;
  const price = readPrice(form.get('price'), parsePrice);
  if (decision === 'confirm' && !price.ok) redirect(`${page}?error=price`);

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('bookings')
    .update(
      decision === 'confirm' && price.ok && price.price !== null
        ? { status: 'confirmed', price: price.price }
        : { status: decision === 'confirm' ? 'confirmed' : 'cancelled' },
    )
    .eq('id', id)
    .eq('tenant_id', tenant.id)
    .eq('status', 'pending')
    .select('id');
  revalidatePath(`/admin/${slug}`, 'layout');
  if (error) redirect(`${page}?error=generic`);
  redirect(data.length === 0 ? `${page}?error=decided` : `${page}?notify=${decision === 'confirm' ? 'confirmed' : 'declined'}`);
}

export async function saveBookingPrice(form: FormData): Promise<void> {
  const parsed = target.safeParse({ slug: form.get('slug'), id: form.get('id') });
  if (!parsed.success) return;
  const { slug, id } = parsed.data;
  const page = `/admin/${slug}/bookings/${id}`;
  const price = readPrice(form.get('price'), parsePrice);
  if (!price.ok) redirect(`${page}?error=price`);
  const tenant = await getTenant(slug);
  if (!tenant) return;

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from('bookings').update({ price: price.price }).eq('id', id).eq('tenant_id', tenant.id);
  revalidatePath(`/admin/${slug}`, 'layout');
  redirect(`${page}?${error ? 'error=generic' : 'priceSaved=1'}`);
}
