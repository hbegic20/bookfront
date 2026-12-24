import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { cache } from 'react';
import { createSupabaseAnonClient as publicClient } from '../supabase/anon';
import { galleryItems, shownSections, type GalleryItem } from './display';
import type { WorkingHoursRow } from './opening-hours';
import { parseTenantConfig, type SectionId, type TenantConfig } from './schema';

export interface Tenant {
  id: string;
  slug: string;
  config: TenantConfig;
}

export function tenantTag(slug: string) {
  return `tenant:${slug}`;
}

async function loadTenant(slug: string): Promise<Tenant | null> {
  'use cache';
  cacheTag(tenantTag(slug));
  cacheLife('hours');
  const { data, error } = await publicClient()
    .from('tenants')
    .select('id, slug, config')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return { id: data.id, slug: data.slug, config: parseTenantConfig(data.config, data.slug) };
}

export const getTenant = cache(loadTenant);

export const getWorkingHours = cache(async (tenantId: string): Promise<WorkingHoursRow[]> => {
  const { data, error } = await publicClient()
    .from('working_hours')
    .select('weekday, opens, closes, staff_id')
    .eq('tenant_id', tenantId);
  if (error) throw error;
  return data ?? [];
});

export interface PublicService {
  id: string;
  name: string;
  description: string;
  price_from: number | null;
  price_to: number | null;
  duration_minutes: number | null;
  duration_days: number | null;
}

export const getServices = cache(async (tenantId: string): Promise<PublicService[]> => {
  const { data, error } = await publicClient()
    .from('services')
    .select('id, name, description, price_from, price_to, duration_minutes, duration_days')
    .eq('tenant_id', tenantId)
    .eq('is_active', true)
    .order('sort');
  if (error) throw error;
  return data ?? [];
});

export interface PublicStaff {
  id: string;
  name: string;
  bio: string;
  photo_path: string | null;
}

export const getStaff = cache(async (tenantId: string): Promise<PublicStaff[]> => {
  const { data, error } = await publicClient()
    .from('staff')
    .select('id, name, bio, photo_path')
    .eq('tenant_id', tenantId)
    .eq('is_active', true)
    .order('sort');
  if (error) throw error;
  return data ?? [];
});

export interface GalleryPhotoItem extends GalleryItem {
  caption: string;
  car: string;
  service: string;
  duration: string;
}

export const getGalleryItems = cache(async (tenantId: string): Promise<GalleryPhotoItem[]> => {
  const client = publicClient();
  const [files, captions] = await Promise.all([
    client.storage.from('gallery').list(tenantId, { limit: 200 }),
    client.from('gallery_captions').select('key, caption, car, service, duration').eq('tenant_id', tenantId),
  ]);
  if (files.error) throw files.error;
  if (captions.error) throw captions.error;
  const byKey = new Map(
    (captions.data ?? []).map((c: { key: string; caption: string; car: string; service: string; duration: string }) => [c.key, c]),
  );
  return galleryItems((files.data ?? []).map((f) => f.name)).map((p) => ({
    key: p.key,
    before: p.before ? `${tenantId}/${p.before}` : null,
    after: `${tenantId}/${p.after}`,
    caption: byKey.get(p.key)?.caption ?? '',
    car: byKey.get(p.key)?.car ?? '',
    service: byKey.get(p.key)?.service ?? '',
    duration: byKey.get(p.key)?.duration ?? '',
  }));
});

export interface PublicVideo {
  key: string;
  src: string;
  poster: string;
  caption: string;
  width: number;
  height: number;
}

export const getVideos = cache(async (tenantId: string): Promise<PublicVideo[]> => {
  const { data, error } = await publicClient()
    .from('videos')
    .select('key, file_ext, caption, width, height')
    .eq('tenant_id', tenantId)
    .order('sort')
    .order('created_at');
  if (error) throw error;
  return (data ?? []).map((v: { key: string; file_ext: string; caption: string; width: number; height: number }) => ({
    key: v.key,
    src: `${tenantId}/${v.key}.${v.file_ext}`,
    poster: `${tenantId}/${v.key}-poster.jpg`,
    caption: v.caption,
    width: v.width,
    height: v.height,
  }));
});

export const getShownSections = cache(async (tenant: Tenant): Promise<SectionId[]> => {
  const { sections, features } = tenant.config;
  const [photos, videos, services, staff] = await Promise.all([
    features.gallery && sections.includes('gallery') ? getGalleryItems(tenant.id) : [],
    sections.includes('videos') ? getVideos(tenant.id) : [],
    sections.includes('services') || sections.includes('priceList') ? getServices(tenant.id) : [],
    sections.includes('team') ? getStaff(tenant.id) : [],
  ]);
  return shownSections(tenant.config, { galleryItems: photos.length, videos: videos.length, services: services.length, staff: staff.length });
});
