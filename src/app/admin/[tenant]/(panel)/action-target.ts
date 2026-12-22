import 'server-only';
import { z } from 'zod';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getTenant } from '@/lib/tenant/get-tenant';

const target = z.object({ slug: z.string().min(1).max(40), id: z.string().uuid() });

export async function actionTarget(form: FormData, section: 'bookings' | 'quotes') {
  const parsed = target.safeParse({ slug: form.get('slug'), id: form.get('id') });
  if (!parsed.success) return null;
  const { slug, id } = parsed.data;
  const tenant = await getTenant(slug);
  if (!tenant) return null;
  return { slug, id, tenant, page: `/admin/${slug}/${section}/${id}`, supabase: await createSupabaseServerClient() };
}
