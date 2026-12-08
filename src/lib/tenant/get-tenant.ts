import 'server-only';
import { cache } from 'react';
import { createClient } from '@supabase/supabase-js';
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

/** Loads and validates one tenant. Cached per request, so layouts and pages can both call it. */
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
