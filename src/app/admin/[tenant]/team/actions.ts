'use server';

import { randomBytes } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { canRemove, parseNewMember } from '@/lib/admin/team';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { ownerTenant } from '../owner';
import { findUser, loadTeam } from './data';

export type AddMemberResult =
  | { ok: true; password: string | null }
  | { ok: false; reason: 'invalid' | 'forbidden' | 'exists' | 'failed' };

export type RemoveMemberResult = { ok: true } | { ok: false; reason: 'forbidden' | 'self' | 'lastOwner' | 'failed' };

export async function addMember(slug: string, values: unknown): Promise<AddMemberResult> {
  const parsed = parseNewMember(values);
  if (!parsed) return { ok: false, reason: 'invalid' };
  const owner = await ownerTenant(slug);
  if (!owner) return { ok: false, reason: 'forbidden' };
  const { tenant } = owner;
  const db = createSupabaseAdminClient();

  try {
    let user = await findUser(db, parsed.id);
    let password: string | null = null;
    if (!user) {
      password = randomBytes(9).toString('base64url');
      const contact = 'email' in parsed.id ? { email: parsed.id.email, email_confirm: true } : { phone: parsed.id.phone, phone_confirm: true };
      const { data, error } = await db.auth.admin.createUser({ ...contact, password });
      if (error) return { ok: false, reason: 'failed' };
      user = data.user;
    } else {
      const { data: existing } = await db
        .from('tenant_members')
        .select('role')
        .eq('tenant_id', tenant.id)
        .eq('user_id', user.id)
        .maybeSingle();
      if (existing) return { ok: false, reason: 'exists' };
    }

    const { error } = await db.from('tenant_members').insert({ tenant_id: tenant.id, user_id: user.id, role: parsed.role });
    if (error) return { ok: false, reason: 'failed' };
    revalidatePath(`/admin/${tenant.slug}/team`);
    return { ok: true, password };
  } catch {
    return { ok: false, reason: 'failed' };
  }
}

export async function removeMember(slug: string, userId: string): Promise<RemoveMemberResult> {
  const owner = await ownerTenant(slug);
  if (!owner || typeof userId !== 'string') return { ok: false, reason: 'forbidden' };
  const { tenant, user } = owner;
  const db = createSupabaseAdminClient();

  try {
    const check = canRemove(await loadTeam(tenant.id, db), userId, user.id);
    if (check === 'missing') return { ok: false, reason: 'failed' };
    if (check !== 'ok') return { ok: false, reason: check };
    const { error } = await db.from('tenant_members').delete().eq('tenant_id', tenant.id).eq('user_id', userId);
    if (error) return { ok: false, reason: 'failed' };
    revalidatePath(`/admin/${tenant.slug}/team`);
    return { ok: true };
  } catch {
    return { ok: false, reason: 'failed' };
  }
}
