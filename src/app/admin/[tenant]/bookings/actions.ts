'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { isBookingStatus, statusOptions } from '@/lib/admin/calendar';
import { readDropOffTime } from '@/lib/admin/drop-off';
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
  if (status === 'ready') redirect(`${page}?notify=ready`);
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
  const fail = (error: 'price' | 'time') =>
    redirect(form.get('back') === 'requests' ? `/admin/${slug}/requests?error=${error}&id=${id}#request-${id}` : `${page}?error=${error}`);

  const confirm = decision === 'confirm';
  const price = readPrice(form.get('price'), parsePrice);
  if (confirm && !price.ok) fail('price');
  const dropOff = readDropOffTime(form.get('dropOffTime'));
  if (confirm && !dropOff.ok) fail('time');

  const changes: Record<string, unknown> = { status: confirm ? 'confirmed' : 'cancelled' };
  if (confirm && price.ok && price.price !== null) changes.price = price.price;
  if (confirm && dropOff.ok && form.has('dropOffTime')) changes.drop_off_time = dropOff.time;

  const { data, error } = await supabase
    .from('bookings')
    .update(changes)
    .eq('id', id)
    .eq('tenant_id', tenant.id)
    .eq('status', 'pending')
    .select('id');
  revalidatePath(`/admin/${slug}`, 'layout');
  if (error) redirect(`${page}?error=generic`);
  redirect(data.length === 0 ? `${page}?error=decided` : `${page}?notify=${confirm ? 'confirmed' : 'declined'}`);
}

export async function saveDropOffTime(form: FormData): Promise<void> {
  const target = await actionTarget(form, 'bookings');
  if (!target) return;
  const { slug, id, tenant, page, supabase } = target;
  const dropOff = readDropOffTime(form.get('dropOffTime'));
  if (!dropOff.ok) redirect(`${page}?error=time`);

  const { error } = await supabase.from('bookings').update({ drop_off_time: dropOff.time }).eq('id', id).eq('tenant_id', tenant.id);
  revalidatePath(`/admin/${slug}`, 'layout');
  redirect(`${page}?${error ? 'error=generic' : 'timeSaved=1'}`);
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
