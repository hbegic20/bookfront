import 'server-only';
import { requestOrigin } from '@/lib/request-origin';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function tenantPublicUrl(tenantId: string, slug: string, path: string): Promise<string> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from('tenant_domains').select('domain').eq('tenant_id', tenantId).limit(1).maybeSingle();
  if (data?.domain) return `https://${data.domain}${path}`;
  return `${await requestOrigin()}/${slug}${path}`;
}
