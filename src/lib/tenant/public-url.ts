import 'server-only';
import { headers } from 'next/headers';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function tenantPublicUrl(tenantId: string, slug: string, path: string): Promise<string> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from('tenant_domains').select('domain').eq('tenant_id', tenantId).limit(1).maybeSingle();
  if (data?.domain) return `https://${data.domain}${path}`;
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000';
  const proto = h.get('x-forwarded-proto') ?? (/^(localhost|127\.)/.test(host) ? 'http' : 'https');
  return `${proto}://${host}/${slug}${path}`;
}
