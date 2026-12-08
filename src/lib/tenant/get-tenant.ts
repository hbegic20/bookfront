import 'server-only';
import { cache } from 'react';
import { createClient } from '@supabase/supabase-js';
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
