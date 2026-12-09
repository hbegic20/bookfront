'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { applyBrand, staleLogo } from '@/lib/admin/brand';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { parseTenantConfig } from '@/lib/tenant/schema';
import type { ContrastPairId } from '@/lib/theme/theme';

export type BrandSaveState =
  | { status: 'idle' }
  | { status: 'saved'; at: number }
  | { status: 'error'; reason: 'invalid' | 'forbidden' | 'failed' }
  | { status: 'error'; reason: 'contrast'; pairs: ContrastPairId[] };

const slugSchema = z.string().min(1).max(40);

export async function saveBrand(_prev: BrandSaveState, form: FormData): Promise<BrandSaveState> {
  const slug = slugSchema.safeParse(form.get('slug'));
  if (!slug.success) return { status: 'error', reason: 'invalid' };
  let patch: unknown;
  try {
    patch = JSON.parse(String(form.get('brand') ?? ''));
  } catch {
    return { status: 'error', reason: 'invalid' };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { status: 'error', reason: 'forbidden' };

  const { data: tenant } = await supabase.from('tenants').select('id, slug, config').eq('slug', slug.data).maybeSingle();
  if (!tenant) return { status: 'error', reason: 'forbidden' };
  const { data: membership } = await supabase
    .from('tenant_members')
    .select('role')
    .eq('tenant_id', tenant.id)
    .eq('user_id', user.id)
    .maybeSingle();
  if (membership?.role !== 'owner') return { status: 'error', reason: 'forbidden' };

  const result = applyBrand(tenant.config, patch, tenant.id);
  if (!result.ok) {
    return result.reason === 'contrast'
      ? { status: 'error', reason: 'contrast', pairs: result.issues.map((i) => i.id) }
      : { status: 'error', reason: 'invalid' };
  }

  const { error } = await supabase
    .from('tenants')
    .update({ config: result.config })
    .eq('id', tenant.id);
  if (error) return { status: 'error', reason: 'failed' };

  const stale = staleLogo(parseTenantConfig(tenant.config, tenant.slug).logo, result.brand.logo, tenant.id);
  if (stale) await supabase.storage.from('branding').remove([stale]);

  revalidatePath(`/${tenant.slug}`, 'layout');
  revalidatePath(`/admin/${tenant.slug}`, 'layout');
  return { status: 'saved', at: Date.now() };
}
