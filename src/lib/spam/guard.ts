import 'server-only';
import { createHmac } from 'node:crypto';
import { headers } from 'next/headers';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { PUBLIC_LIMITS, clientIp, type PublicRequestKind } from './limits';

export async function allowPublicRequest(kind: PublicRequestKind, slug: string): Promise<boolean> {
  const ip = clientIp(await headers());
  if (!ip) return true;
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';
  const hashed = createHmac('sha256', secret).update(ip).digest('hex').slice(0, 32);
  const { max, windowSeconds } = PUBLIC_LIMITS[kind];
  const { data, error } = await createSupabaseAdminClient().rpc('take_rate_limit', {
    p_key: `${kind}:${slug}:${hashed}`,
    p_max: max,
    p_window_seconds: windowSeconds,
  });
  if (error) {
    console.error('Rate limit check failed', error);
    return true;
  }
  return data === true;
}
