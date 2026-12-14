'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { safeAdminPath } from '@/lib/admin/safe-next';
import { requestOrigin } from '@/lib/request-origin';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export type LoginResult = { ok: true } | { ok: false; error: 'invalidCode' | 'rateLimited' };

const email = z.string().trim().toLowerCase().email().max(200);

export async function sendLoginCode(input: { email: string; next: string }): Promise<LoginResult> {
  const parsed = email.safeParse(input.email);
  if (!parsed.success) return { ok: true };
  const next = safeAdminPath(input.next);
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: {
      shouldCreateUser: false,
      emailRedirectTo: `${await requestOrigin()}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });
  if (error?.status === 429) return { ok: false, error: 'rateLimited' };
  return { ok: true };
}

export async function verifyLoginCode(input: { email: string; code: string; next: string }): Promise<LoginResult> {
  const parsed = z.object({ email, code: z.string().trim().regex(/^\d{6}$/) }).safeParse(input);
  if (!parsed.success) return { ok: false, error: 'invalidCode' };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.verifyOtp({ email: parsed.data.email, token: parsed.data.code, type: 'email' });
  if (error) return { ok: false, error: error.status === 429 ? 'rateLimited' : 'invalidCode' };
  redirect(safeAdminPath(input.next));
}

export async function signOut(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect('/admin/login');
}
