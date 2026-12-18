import 'server-only';
import * as webpush from 'web-push';
import { createSupabaseAdminClient } from '../supabase/admin';
import type { PushPayload } from './notifications';

let configured = false;

export function pushConfigured(): boolean {
  const { NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;
  return !!(NEXT_PUBLIC_VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY && VAPID_SUBJECT);
}

function configure() {
  if (configured) return;
  const { NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;
  if (!NEXT_PUBLIC_VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY || !VAPID_SUBJECT) {
    throw new Error('VAPID keys are not configured (see docs/PWA.md)');
  }
  webpush.setVapidDetails(VAPID_SUBJECT, NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
  configured = true;
}

export interface PushTarget {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

export async function sendPushToTenant(tenantId: string, slug: string, payload: PushPayload): Promise<{ sent: number; removed: number }> {
  const { data: subs, error } = await createSupabaseAdminClient()
    .from('push_subscriptions')
    .select('id, endpoint, p256dh, auth')
    .eq('tenant_id', tenantId);
  if (error) throw error;
  return sendPush(subs ?? [], slug, payload);
}

export async function sendPush(subs: PushTarget[], slug: string, payload: PushPayload): Promise<{ sent: number; removed: number }> {
  configure();
  const body = JSON.stringify({
    ...payload,
    icon: `/${slug}/icons/admin-192.png`,
    badge: `/${slug}/icons/admin-192.png`,
  });

  let sent = 0;
  const gone: string[] = [];
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          body,
          { TTL: 60 * 60 * 24, urgency: 'high', topic: payload.tag.slice(0, 32) },
        );
        sent++;
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) gone.push(s.id);
        else console.error('Push failed', status, err);
      }
    }),
  );

  if (gone.length) await createSupabaseAdminClient().from('push_subscriptions').delete().in('id', gone);
  return { sent, removed: gone.length };
}
