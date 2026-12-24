'use server';

import { z } from 'zod';
import { applyContact, applyContent } from '@/lib/admin/content';
import { ownerTenant, refreshTenant } from '../owner';

export type ContentSaveState =
  | { status: 'idle' }
  | { status: 'saved'; at: number }
  | { status: 'error'; reason: 'invalid' | 'forbidden' | 'failed' };

const slugSchema = z.string().min(1).max(40);

export async function saveContent(_prev: ContentSaveState, form: FormData): Promise<ContentSaveState> {
  const slug = slugSchema.safeParse(form.get('slug'));
  if (!slug.success) return { status: 'error', reason: 'invalid' };
  let patch: unknown;
  let contact: unknown;
  try {
    patch = JSON.parse(String(form.get('content') ?? ''));
    contact = JSON.parse(String(form.get('contact') ?? ''));
  } catch {
    return { status: 'error', reason: 'invalid' };
  }

  const owner = await ownerTenant(slug.data);
  if (!owner) return { status: 'error', reason: 'forbidden' };
  const { supabase, tenant } = owner;

  const withContact = applyContact(tenant.config, contact);
  if (!withContact.ok) return { status: 'error', reason: 'invalid' };
  const result = applyContent(withContact.config, patch);
  if (!result.ok) return { status: 'error', reason: 'invalid' };

  const { error } = await supabase.from('tenants').update({ config: result.config }).eq('id', tenant.id);
  if (error) return { status: 'error', reason: 'failed' };

  refreshTenant(tenant.slug);
  return { status: 'saved', at: Date.now() };
}
