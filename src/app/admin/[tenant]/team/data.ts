import 'server-only';
import type { User } from '@supabase/supabase-js';
import { loginLabel, matchesLogin, sortMembers, type MemberRole, type TeamMember } from '@/lib/admin/team';
import type { LoginId } from '@/lib/admin/login-id';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';

type AdminClient = ReturnType<typeof createSupabaseAdminClient>;

const PAGE_SIZE = 200;

export async function loadTeam(tenantId: string, db: AdminClient = createSupabaseAdminClient()): Promise<TeamMember[]> {
  const { data, error } = await db.from('tenant_members').select('user_id, role').eq('tenant_id', tenantId);
  if (error) throw error;
  const members = await Promise.all(
    (data ?? []).map(async (row: { user_id: string; role: MemberRole }) => {
      const { data: found } = await db.auth.admin.getUserById(row.user_id);
      return { userId: row.user_id, role: row.role, login: found.user ? loginLabel(found.user) : '' };
    }),
  );
  return sortMembers(members);
}

export async function findUser(db: AdminClient, id: LoginId): Promise<User | null> {
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: PAGE_SIZE });
    if (error) throw error;
    const user = data.users.find((u) => matchesLogin(u, id));
    if (user || data.users.length < PAGE_SIZE) return user ?? null;
  }
}
