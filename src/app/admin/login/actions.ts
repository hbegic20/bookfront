'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { parseLoginId } from '@/lib/admin/login-id';
import { tenantLoginPath } from '@/lib/admin/login-path';
import { safeAdminPath } from '@/lib/admin/safe-next';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export type LoginResult = { ok: false; error: 'invalidLogin' | 'rateLimited' };

const input = z.object({ login: z.string().max(200), password: z.string().min(1).max(200) });

export async function signIn(values: { login: string; password: string; next: string }): Promise<LoginResult> {
  const parsed = input.safeParse(values);
  const id = parsed.success ? parseLoginId(parsed.data.login) : null;
  if (!parsed.success || !id) return { ok: false, error: 'invalidLogin' };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ ...id, password: parsed.data.password });
  if (error) return { ok: false, error: error.status === 429 ? 'rateLimited' : 'invalidLogin' };
  redirect(safeAdminPath(values.next));
}

export async function signOut(form?: FormData): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect(tenantLoginPath(form?.get('slug')));
}
