import 'server-only';
import { cache } from 'react';
import { createClient } from '@supabase/supabase-js';
import { galleryPairs, type GalleryPair } from './display';
import type { WorkingHoursRow } from './opening-hours';
import { parseTenantConfig, type TenantConfig } from './schema';

export interface Tenant {
  id: string;
  slug: string;
  config: TenantConfig;
}

function publicClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
}

export const getTenant = cache(async (slug: string): Promise<Tenant | null> => {
  const { data, error } = await publicClient()
    .from('tenants')
    .select('id, slug, config')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return { id: data.id, slug: data.slug, config: parseTenantConfig(data.config, data.slug) };
});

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

export const getGalleryPairs = cache(async (tenantId: string): Promise<GalleryPair[]> => {
  const { data, error } = await publicClient().storage.from('gallery').list(tenantId, { limit: 200 });
  if (error) throw error;
  return galleryPairs((data ?? []).map((f) => f.name)).map((p) => ({
    key: p.key,
    before: `${tenantId}/${p.before}`,
    after: `${tenantId}/${p.after}`,
  }));
});
