'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { parsePrice } from '@/lib/quote/price';
import { actionTarget } from '../action-target';

const offer = z.object({
  serviceId: z.string().uuid(),
  price: z.string().transform((v, ctx) => parsePrice(v) ?? (ctx.addIssue({ code: 'custom' }), z.NEVER)),
  days: z.coerce.number().int().min(1).max(30),
});

export async function replyToQuote(form: FormData): Promise<void> {
  const target = await actionTarget(form, 'quotes');
  if (!target || target.tenant.config.booking.mode !== 'day_capacity') return;
  const { slug, id, tenant, page: back, supabase } = target;
  const o = offer.safeParse({
    serviceId: form.get('serviceId'),
    price: String(form.get('price') ?? ''),
    days: form.get('days'),
  });
  if (!o.success) redirect(`${back}?error=invalid`);

  const { data: service } = await supabase
    .from('services')
    .select('id')
    .eq('id', o.data.serviceId)
    .eq('tenant_id', tenant.id)
    .not('duration_days', 'is', null)
    .maybeSingle();
  if (!service) redirect(`${back}?error=invalid`);

  const { error } = await supabase
    .from('quote_requests')
    .update({
      service_id: o.data.serviceId,
      quoted_price: o.data.price,
      quoted_days: o.data.days,
      status: 'quoted',
      quoted_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('tenant_id', tenant.id)
    .in('status', ['new', 'quoted']);
  revalidatePath(`/admin/${slug}`, 'layout');
  redirect(error ? `${back}?error=invalid` : back);
}

export async function setQuoteStatus(form: FormData): Promise<void> {
  const status = String(form.get('status') ?? '');
  if (status !== 'declined' && status !== 'new') return;
  const target = await actionTarget(form, 'quotes');
  if (!target) return;
  const { slug, id, tenant, page, supabase } = target;
  await supabase
    .from('quote_requests')
    .update({ status })
    .eq('id', id)
    .eq('tenant_id', tenant.id)
    .neq('status', 'accepted');
  revalidatePath(`/admin/${slug}`, 'layout');
  redirect(page);
}
