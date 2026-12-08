'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { parsePrice } from '@/lib/quote/price';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getTenant } from '@/lib/tenant/get-tenant';

const target = z.object({ slug: z.string().min(1).max(40), id: z.string().uuid() });
const offer = z.object({
  serviceId: z.string().uuid(),
  price: z.string().transform((v, ctx) => parsePrice(v) ?? (ctx.addIssue({ code: 'custom' }), z.NEVER)),
  days: z.coerce.number().int().min(1).max(30),
});

export async function replyToQuote(form: FormData): Promise<void> {
  const t = target.safeParse({ slug: form.get('slug'), id: form.get('id') });
  if (!t.success) return;
  const { slug, id } = t.data;
  const back = `/admin/${slug}/quotes/${id}`;
  const o = offer.safeParse({
    serviceId: form.get('serviceId'),
    price: String(form.get('price') ?? ''),
    days: form.get('days'),
  });
  if (!o.success) redirect(`${back}?error=invalid`);

  const tenant = await getTenant(slug);
  if (!tenant || tenant.config.booking.mode !== 'day_capacity') return;
  const supabase = await createSupabaseServerClient();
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
  const t = target.safeParse({ slug: form.get('slug'), id: form.get('id') });
  const status = String(form.get('status') ?? '');
  if (!t.success || (status !== 'declined' && status !== 'new')) return;
  const { slug, id } = t.data;
  const tenant = await getTenant(slug);
  if (!tenant) return;
  const supabase = await createSupabaseServerClient();
  await supabase
    .from('quote_requests')
    .update({ status })
    .eq('id', id)
    .eq('tenant_id', tenant.id)
    .neq('status', 'accepted');
  revalidatePath(`/admin/${slug}`, 'layout');
  redirect(`/admin/${slug}/quotes/${id}`);
}
