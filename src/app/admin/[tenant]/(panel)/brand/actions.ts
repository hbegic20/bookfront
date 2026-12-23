'use server';

import { z } from 'zod';
import { applyBrand, staleLogo } from '@/lib/admin/brand';
import { parseTenantConfig } from '@/lib/tenant/schema';
import type { ContrastPairId } from '@/lib/theme/theme';
import { ownerTenant, refreshTenant } from '../owner';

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

  const owner = await ownerTenant(slug.data);
  if (!owner) return { status: 'error', reason: 'forbidden' };
  const { supabase, tenant } = owner;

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

  refreshTenant(tenant.slug);
  return { status: 'saved', at: Date.now() };
}
