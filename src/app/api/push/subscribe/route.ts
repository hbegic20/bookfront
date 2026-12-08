import { z } from 'zod';
import { createSupabaseServerClient } from '@/lib/supabase/server';

/**
 * Saves or removes an owner's push subscription.
 * Runs as the signed-in user, so RLS on push_subscriptions makes sure people can
 * only subscribe for tenants they belong to.
 */

const subscribeBody = z.object({
  tenantId: z.string().uuid(),
  subscription: z.object({
    endpoint: z.string().url(),
    keys: z.object({ p256dh: z.string().min(1), auth: z.string().min(1) }),
  }),
});

const unsubscribeBody = z.object({ endpoint: z.string().url() });

export async function POST(request: Request) {
  const parsed = subscribeBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response('Invalid subscription', { status: 400 });

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Response('Not signed in', { status: 401 });

  const { tenantId, subscription } = parsed.data;
  const { error } = await supabase.from('push_subscriptions').upsert(
    {
      tenant_id: tenantId,
      user_id: user.id,
      endpoint: subscription.endpoint,
      p256dh: subscription.keys.p256dh,
      auth: subscription.keys.auth,
      user_agent: request.headers.get('user-agent')?.slice(0, 300) ?? '',
    },
    { onConflict: 'endpoint' },
  );
  if (error) return new Response(error.message, { status: 403 });
  return new Response(null, { status: 204 });
}

export async function DELETE(request: Request) {
  const parsed = unsubscribeBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response('Invalid body', { status: 400 });

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from('push_subscriptions').delete().eq('endpoint', parsed.data.endpoint);
  if (error) return new Response(error.message, { status: 403 });
  return new Response(null, { status: 204 });
}
