import 'server-only';
import { revalidatePath, updateTag } from 'next/cache';
import { z } from 'zod';
import { getAdminSession, getMemberRole } from '@/lib/admin/session';
import { tenantTag } from '@/lib/tenant/get-tenant';

const slugSchema = z.string().min(1).max(40);

export async function ownerTenant(slug: unknown) {
  const parsed = slugSchema.safeParse(slug);
  if (!parsed.success) return null;
  const { supabase, user } = await getAdminSession();
  if (!user) return null;
  const { data: tenant } = await supabase.from('tenants').select('id, slug, config').eq('slug', parsed.data).maybeSingle();
  if (!tenant || (await getMemberRole(tenant.id)) !== 'owner') return null;
  return { supabase, tenant, user };
}

export type OwnerTenant = NonNullable<Awaited<ReturnType<typeof ownerTenant>>>;

export function refreshTenant(slug: string) {
  updateTag(tenantTag(slug));
  revalidatePath(`/${slug}`, 'layout');
  revalidatePath(`/admin/${slug}`, 'layout');
}
