import 'server-only';
import webpush from 'web-push';
import { createSupabaseAdminClient } from '../supabase/admin';
import type { PushPayload } from './notifications';

/**
 * Sends a push notification to every owner/staff device subscribed for a tenant.
 * Runs on the server (Netlify Function, Node runtime). Call it with `after()` from a
 * Server Action so the customer's booking response is not delayed.
 * Subscriptions that the push service reports as gone (404/410) are deleted.
 */

let configured = false;
function configure() {
  if (configured) return;
  const { NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;
  if (!NEXT_PUBLIC_VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY || !VAPID_SUBJECT) {
    throw new Error('VAPID keys are not configured (see docs/PWA.md)');
  }
  webpush.setVapidDetails(VAPID_SUBJECT, NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
  configured = true;
}

export async function sendPushToTenant(tenantId: string, slug: string, payload: PushPayload): Promise<{ sent: number; removed: number }> {
  configure();
  const db = createSupabaseAdminClient();
  const { data: subs, error } = await db
    .from('push_subscriptions')
    .select('id, endpoint, p256dh, auth')
    .eq('tenant_id', tenantId);
  if (error) throw error;

  const body = JSON.stringify({
    ...payload,
    icon: `/${slug}/icons/admin-192.png`,
    badge: `/${slug}/icons/admin-192.png`,
  });

  let sent = 0;
  const gone: string[] = [];
  await Promise.all(
    (subs ?? []).map(async (s) => {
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

  if (gone.length) await db.from('push_subscriptions').delete().in('id', gone);
  return { sent, removed: gone.length };
}
