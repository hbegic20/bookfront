-- Push subscriptions for owners/staff (PWA notifications: new booking, new quote).
-- One row per device/browser. The browser's endpoint URL is unique.

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique check (endpoint like 'https://%'),
  p256dh text not null,
  auth text not null,
  user_agent text not null default '',
  created_at timestamptz not null default now()
);

create index on public.push_subscriptions (tenant_id);

alter table public.push_subscriptions enable row level security;

-- A user manages only their own devices, and only for tenants they belong to.
-- Sending is done server-side with the service role (src/lib/pwa/push.ts).
create policy "members manage own push subscriptions" on public.push_subscriptions
  for all
  using (user_id = auth.uid() and public.is_tenant_member(tenant_id))
  with check (user_id = auth.uid() and public.is_tenant_member(tenant_id));
