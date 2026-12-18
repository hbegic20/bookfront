'use server';

import { z } from 'zod';
import { testNotification } from '@/lib/pwa/notifications';
import { pushConfigured, sendPush } from '@/lib/pwa/push';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getTenant } from '@/lib/tenant/get-tenant';

export type TestPushResult = { ok: true } | { ok: false; reason: 'notConfigured' | 'notSubscribed' | 'failed' };

const input = z.object({ slug: z.string().min(1).max(40), endpoint: z.string().url().max(1000) });

export async function sendTestPush(slug: string, endpoint: string): Promise<TestPushResult> {
  const parsed = input.safeParse({ slug, endpoint });
  if (!parsed.success) return { ok: false, reason: 'notSubscribed' };
  if (!pushConfigured()) return { ok: false, reason: 'notConfigured' };
  const tenant = await getTenant(parsed.data.slug);
  if (!tenant) return { ok: false, reason: 'notSubscribed' };

  const supabase = await createSupabaseServerClient();
  const { data: sub } = await supabase
    .from('push_subscriptions')
    .select('id, endpoint, p256dh, auth')
    .eq('tenant_id', tenant.id)
    .eq('endpoint', parsed.data.endpoint)
    .maybeSingle();
  if (!sub) return { ok: false, reason: 'notSubscribed' };

  try {
    const { sent } = await sendPush([sub], tenant.slug, testNotification({ slug: tenant.slug, locale: tenant.config.defaultLocale }));
    return sent === 1 ? { ok: true } : { ok: false, reason: 'notSubscribed' };
  } catch (err) {
    console.error('Test push failed', err);
    return { ok: false, reason: 'failed' };
  }
}
