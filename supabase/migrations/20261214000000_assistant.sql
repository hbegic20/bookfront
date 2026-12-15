create type assistant_status as enum ('ai', 'needs_human', 'closed');
create type assistant_role as enum ('customer', 'assistant', 'owner', 'tool');

create table public.assistant_conversations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  public_token uuid not null unique default gen_random_uuid(),
  status assistant_status not null default 'ai',
  handoff_reason text,
  customer_name text,
  customer_phone text,
  locale text not null default 'bs' check (locale in ('bs', 'en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, tenant_id)
);

create table public.assistant_messages (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  conversation_id uuid not null,
  role assistant_role not null,
  content text not null default '',
  tool_name text,
  tool_payload jsonb,
  created_at timestamptz not null default now(),
  foreign key (conversation_id, tenant_id)
    references public.assistant_conversations(id, tenant_id) on delete cascade,
  check ((role = 'tool') = (tool_name is not null))
);

create index on public.assistant_conversations (tenant_id, status, updated_at desc);
create index on public.assistant_messages (conversation_id, created_at);

create trigger assistant_conversations_touch before update on public.assistant_conversations
  for each row execute function public.touch_updated_at();

alter table public.assistant_conversations enable row level security;
alter table public.assistant_messages enable row level security;

create policy "members manage assistant conversations" on public.assistant_conversations
  for all using (public.is_tenant_member(tenant_id)) with check (public.is_tenant_member(tenant_id));
create policy "members manage assistant messages" on public.assistant_messages
  for all using (public.is_tenant_member(tenant_id)) with check (public.is_tenant_member(tenant_id));
