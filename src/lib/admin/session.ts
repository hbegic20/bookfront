import 'server-only';
import { cache } from 'react';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { memberRole } from '@/lib/tenant/membership';

export interface SessionUser {
  id: string;
  email: string;
  phone: string;
}

export const getAdminSession = cache(async () => {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const user: SessionUser | null = claims ? { id: claims.sub, email: claims.email ?? '', phone: claims.phone ?? '' } : null;
  return { supabase, user };
});

export const getMemberRole = cache(async (tenantId: string) => {
  const { supabase, user } = await getAdminSession();
  return user ? memberRole(supabase, tenantId, user.id) : null;
});
