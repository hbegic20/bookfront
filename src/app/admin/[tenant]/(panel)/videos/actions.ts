'use server';

import { captionSchema } from '@/lib/admin/gallery';
import {
  VIDEOS_MAX,
  applyVideosVisibility,
  isVideoKey,
  moveKey,
  newVideoSchema,
  posterPath,
  videoPath,
  type VideoExt,
} from '@/lib/admin/videos';
import { ownerTenant, refreshTenant } from '../owner';

export type VideoActionResult = { ok: true } | { ok: false; reason: 'invalid' | 'forbidden' | 'failed' | 'full' };

export async function videoAdded(slug: string, video: unknown): Promise<VideoActionResult> {
  const parsed = newVideoSchema.safeParse(video);
  if (!parsed.success) return { ok: false, reason: 'invalid' };
  const owner = await ownerTenant(slug);
  if (!owner) return { ok: false, reason: 'forbidden' };
  const { supabase, tenant } = owner;

  const { data: rows, error: listError } = await supabase.from('videos').select('sort').eq('tenant_id', tenant.id);
  if (listError) return { ok: false, reason: 'failed' };
  if ((rows ?? []).length >= VIDEOS_MAX) return { ok: false, reason: 'full' };
  const sort = Math.max(-1, ...(rows ?? []).map((r: { sort: number }) => r.sort)) + 1;

  const { key, ext, caption, width, height } = parsed.data;
  const { error } = await supabase.from('videos').insert({ tenant_id: tenant.id, key, file_ext: ext, caption, width, height, sort });
  if (error) return { ok: false, reason: 'failed' };
  if ((rows ?? []).length === 0) {
    const shown = applyVideosVisibility(tenant.config, true);
    if (shown.ok) await supabase.from('tenants').update({ config: shown.config }).eq('id', tenant.id);
  }
  refreshTenant(tenant.slug);
  return { ok: true };
}

export async function saveVideoCaption(slug: string, key: string, caption: string): Promise<VideoActionResult> {
  const text = captionSchema.safeParse(caption);
  if (!isVideoKey(key) || !text.success) return { ok: false, reason: 'invalid' };
  const owner = await ownerTenant(slug);
  if (!owner) return { ok: false, reason: 'forbidden' };
  const { supabase, tenant } = owner;
  const { error } = await supabase.from('videos').update({ caption: text.data }).eq('tenant_id', tenant.id).eq('key', key);
  if (error) return { ok: false, reason: 'failed' };
  refreshTenant(tenant.slug);
  return { ok: true };
}

export async function moveVideo(slug: string, key: string, direction: number): Promise<VideoActionResult> {
  if (!isVideoKey(key) || (direction !== -1 && direction !== 1)) return { ok: false, reason: 'invalid' };
  const owner = await ownerTenant(slug);
  if (!owner) return { ok: false, reason: 'forbidden' };
  const { supabase, tenant } = owner;

  const { data: rows, error: listError } = await supabase
    .from('videos')
    .select('key')
    .eq('tenant_id', tenant.id)
    .order('sort')
    .order('created_at');
  if (listError) return { ok: false, reason: 'failed' };
  const order = moveKey((rows ?? []).map((r: { key: string }) => r.key), key, direction);
  const results = await Promise.all(
    order.map((k, sort) => supabase.from('videos').update({ sort }).eq('tenant_id', tenant.id).eq('key', k)),
  );
  if (results.some((r) => r.error)) return { ok: false, reason: 'failed' };
  refreshTenant(tenant.slug);
  return { ok: true };
}

export async function deleteVideo(slug: string, key: string): Promise<VideoActionResult> {
  if (!isVideoKey(key)) return { ok: false, reason: 'invalid' };
  const owner = await ownerTenant(slug);
  if (!owner) return { ok: false, reason: 'forbidden' };
  const { supabase, tenant } = owner;

  const { data: row, error: readError } = await supabase
    .from('videos')
    .select('file_ext')
    .eq('tenant_id', tenant.id)
    .eq('key', key)
    .maybeSingle();
  if (readError || !row) return { ok: false, reason: 'failed' };
  const { error: removeError } = await supabase.storage
    .from('videos')
    .remove([videoPath(tenant.id, key, row.file_ext as VideoExt), posterPath(tenant.id, key)]);
  if (removeError) return { ok: false, reason: 'failed' };
  const { error } = await supabase.from('videos').delete().eq('tenant_id', tenant.id).eq('key', key);
  if (error) return { ok: false, reason: 'failed' };
  refreshTenant(tenant.slug);
  return { ok: true };
}

export async function setVideosVisible(slug: string, visible: boolean): Promise<VideoActionResult> {
  const owner = await ownerTenant(slug);
  if (!owner) return { ok: false, reason: 'forbidden' };
  const { supabase, tenant } = owner;
  const result = applyVideosVisibility(tenant.config, visible === true);
  if (!result.ok) return { ok: false, reason: 'invalid' };
  const { error } = await supabase.from('tenants').update({ config: result.config }).eq('id', tenant.id);
  if (error) return { ok: false, reason: 'failed' };
  refreshTenant(tenant.slug);
  return { ok: true };
}
