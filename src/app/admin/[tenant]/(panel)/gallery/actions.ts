'use server';

import { applyGalleryVisibility, detailsSchema, galleryFileKey, hasDetails, isGalleryKey, type GalleryDetails } from '@/lib/admin/gallery';
import { ownerTenant, refreshTenant, type OwnerTenant } from '../owner';

export type GalleryActionResult = { ok: true } | { ok: false; reason: 'invalid' | 'forbidden' | 'failed' };

async function writeDetails(owner: OwnerTenant, key: string, details: GalleryDetails) {
  const { supabase, tenant } = owner;
  const query = hasDetails(details)
    ? supabase.from('gallery_captions').upsert({ tenant_id: tenant.id, key, ...details, updated_at: new Date().toISOString() })
    : supabase.from('gallery_captions').delete().eq('tenant_id', tenant.id).eq('key', key);
  const { error } = await query;
  return !error;
}

export async function galleryAdded(slug: string, key: string, details: GalleryDetails): Promise<GalleryActionResult> {
  const parsed = detailsSchema.safeParse(details);
  if (!isGalleryKey(key) || !parsed.success) return { ok: false, reason: 'invalid' };
  const owner = await ownerTenant(slug);
  if (!owner) return { ok: false, reason: 'forbidden' };
  if (hasDetails(parsed.data) && !(await writeDetails(owner, key, parsed.data))) return { ok: false, reason: 'failed' };
  refreshTenant(owner.tenant.slug);
  return { ok: true };
}

export async function saveGalleryDetails(slug: string, key: string, details: GalleryDetails): Promise<GalleryActionResult> {
  const parsed = detailsSchema.safeParse(details);
  if (!isGalleryKey(key) || !parsed.success) return { ok: false, reason: 'invalid' };
  const owner = await ownerTenant(slug);
  if (!owner) return { ok: false, reason: 'forbidden' };
  if (!(await writeDetails(owner, key, parsed.data))) return { ok: false, reason: 'failed' };
  refreshTenant(owner.tenant.slug);
  return { ok: true };
}

export async function deleteGalleryItem(slug: string, key: string): Promise<GalleryActionResult> {
  if (!isGalleryKey(key)) return { ok: false, reason: 'invalid' };
  const owner = await ownerTenant(slug);
  if (!owner) return { ok: false, reason: 'forbidden' };
  const { supabase, tenant } = owner;

  const { data: files, error: listError } = await supabase.storage.from('gallery').list(tenant.id, { limit: 1000 });
  if (listError) return { ok: false, reason: 'failed' };
  const paths = (files ?? []).filter((f) => galleryFileKey(f.name) === key).map((f) => `${tenant.id}/${f.name}`);
  if (paths.length > 0) {
    const { error } = await supabase.storage.from('gallery').remove(paths);
    if (error) return { ok: false, reason: 'failed' };
  }
  await supabase.from('gallery_captions').delete().eq('tenant_id', tenant.id).eq('key', key);
  refreshTenant(tenant.slug);
  return { ok: true };
}

export async function setGalleryVisible(slug: string, visible: boolean): Promise<GalleryActionResult> {
  const owner = await ownerTenant(slug);
  if (!owner) return { ok: false, reason: 'forbidden' };
  const { supabase, tenant } = owner;
  const result = applyGalleryVisibility(tenant.config, visible === true);
  if (!result.ok) return { ok: false, reason: 'invalid' };
  const { error } = await supabase.from('tenants').update({ config: result.config }).eq('id', tenant.id);
  if (error) return { ok: false, reason: 'failed' };
  refreshTenant(tenant.slug);
  return { ok: true };
}
