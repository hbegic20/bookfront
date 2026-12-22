import 'server-only';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { memberRole } from '@/lib/tenant/membership';

const slugSchema = z.string().min(1).max(40);

export async function ownerTenant(slug: unknown) {
  const parsed = slugSchema.safeParse(slug);
  if (!parsed.success) return null;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: tenant } = await supabase.from('tenants').select('id, slug, config').eq('slug', parsed.data).maybeSingle();
  if (!tenant || (await memberRole(supabase, tenant.id, user.id)) !== 'owner') return null;
  return { supabase, tenant, user };
}

export type OwnerTenant = NonNullable<Awaited<ReturnType<typeof ownerTenant>>>;

export function refreshTenant(slug: string) {
  revalidatePath(`/${slug}`, 'layout');
  revalidatePath(`/admin/${slug}`, 'layout');
}
