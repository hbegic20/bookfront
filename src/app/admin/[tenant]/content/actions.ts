'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { applyContent } from '@/lib/admin/content';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { memberRole } from '@/lib/tenant/membership';

export type ContentSaveState =
  | { status: 'idle' }
  | { status: 'saved'; at: number }
  | { status: 'error'; reason: 'invalid' | 'forbidden' | 'failed' };

const slugSchema = z.string().min(1).max(40);

export async function saveContent(_prev: ContentSaveState, form: FormData): Promise<ContentSaveState> {
  const slug = slugSchema.safeParse(form.get('slug'));
  if (!slug.success) return { status: 'error', reason: 'invalid' };
  let patch: unknown;
  try {
    patch = JSON.parse(String(form.get('content') ?? ''));
  } catch {
    return { status: 'error', reason: 'invalid' };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { status: 'error', reason: 'forbidden' };

  const { data: tenant } = await supabase.from('tenants').select('id, slug, config').eq('slug', slug.data).maybeSingle();
  if (!tenant) return { status: 'error', reason: 'forbidden' };
  if ((await memberRole(supabase, tenant.id, user.id)) !== 'owner') return { status: 'error', reason: 'forbidden' };

  const result = applyContent(tenant.config, patch);
  if (!result.ok) return { status: 'error', reason: 'invalid' };

  const { error } = await supabase.from('tenants').update({ config: result.config }).eq('id', tenant.id);
  if (error) return { status: 'error', reason: 'failed' };

  revalidatePath(`/${tenant.slug}`, 'layout');
  revalidatePath(`/admin/${tenant.slug}`, 'layout');
  return { status: 'saved', at: Date.now() };
}
