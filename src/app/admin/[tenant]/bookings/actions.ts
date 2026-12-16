'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { isBookingStatus, statusOptions } from '@/lib/admin/calendar';
import { readPrice } from '@/lib/admin/price';
import { parsePrice } from '@/lib/quote/price';
import { actionTarget } from '../action-target';

export async function updateBookingStatus(form: FormData): Promise<void> {
  const status = String(form.get('status') ?? '');
  if (!isBookingStatus(status)) return;
  const target = await actionTarget(form, 'bookings');
  if (!target || !statusOptions(target.tenant.config.booking.mode).includes(status)) return;
  const { slug, id, tenant, page, supabase } = target;

  const { error } = await supabase.from('bookings').update({ status }).eq('id', id).eq('tenant_id', tenant.id);
  revalidatePath(`/admin/${slug}`, 'layout');
  if (error) redirect(`${page}?error=${error.code === '23P01' ? 'slot_taken' : 'generic'}`);
}

export async function saveInternalNote(form: FormData): Promise<void> {
  const target = await actionTarget(form, 'bookings');
  if (!target) return;
  const { slug, id, tenant, page, supabase } = target;
  const note = String(form.get('note') ?? '').slice(0, 2000);

  const { error } = await supabase.from('bookings').update({ internal_note: note }).eq('id', id).eq('tenant_id', tenant.id);
  revalidatePath(`/admin/${slug}`, 'layout');
  redirect(`${page}?${error ? 'error=generic' : 'saved=1'}`);
}

export async function decideRequest(form: FormData): Promise<void> {
  const decision = String(form.get('decision') ?? '');
  if (decision !== 'confirm' && decision !== 'decline') return;
  const target = await actionTarget(form, 'bookings');
  if (!target) return;
  const { slug, id, tenant, page, supabase } = target;
  const price = readPrice(form.get('price'), parsePrice);
  if (decision === 'confirm' && !price.ok) {
    redirect(form.get('back') === 'requests' ? `/admin/${slug}/requests?error=price&id=${id}#request-${id}` : `${page}?error=price`);
  }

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
  const target = await actionTarget(form, 'bookings');
  if (!target) return;
  const { slug, id, tenant, page, supabase } = target;
  const price = readPrice(form.get('price'), parsePrice);
  if (!price.ok) redirect(`${page}?error=price`);

  const { error } = await supabase.from('bookings').update({ price: price.price }).eq('id', id).eq('tenant_id', tenant.id);
  revalidatePath(`/admin/${slug}`, 'layout');
  redirect(`${page}?${error ? 'error=generic' : 'priceSaved=1'}`);
}
