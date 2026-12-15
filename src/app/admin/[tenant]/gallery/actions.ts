'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { applyGalleryVisibility, galleryFileKey, isGalleryKey } from '@/lib/admin/gallery';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { memberRole } from '@/lib/tenant/membership';

export type GalleryActionResult = { ok: true } | { ok: false; reason: 'invalid' | 'forbidden' | 'failed' };

const slugSchema = z.string().min(1).max(40);

async function ownerTenant(slug: unknown) {
  const parsed = slugSchema.safeParse(slug);
  if (!parsed.success) return null;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: tenant } = await supabase.from('tenants').select('id, slug, config').eq('slug', parsed.data).maybeSingle();
  if (!tenant || (await memberRole(supabase, tenant.id, user.id)) !== 'owner') return null;
  return { supabase, tenant };
}

function refresh(slug: string) {
  revalidatePath(`/${slug}`, 'layout');
  revalidatePath(`/admin/${slug}`, 'layout');
}

export async function galleryChanged(slug: string): Promise<GalleryActionResult> {
  const owner = await ownerTenant(slug);
  if (!owner) return { ok: false, reason: 'forbidden' };
  refresh(owner.tenant.slug);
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
  if (paths.length === 0) return { ok: true };

  const { error } = await supabase.storage.from('gallery').remove(paths);
  if (error) return { ok: false, reason: 'failed' };
  refresh(tenant.slug);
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
  refresh(tenant.slug);
  return { ok: true };
}
