import 'server-only';
import { createClient } from '@supabase/supabase-js';

/**
 * Service-role client: BYPASSES row level security.
 * Only for trusted server code that must act across users, e.g. sending push
 * notifications to all owners of a tenant. Never import this from a client component.
 */
export function createSupabaseAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error('SUPABASE_SERVICE_ROLE_KEY is not set');
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, { auth: { persistSession: false } });
}
