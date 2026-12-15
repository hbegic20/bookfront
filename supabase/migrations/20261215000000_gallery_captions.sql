-- Captions for gallery photos. Photos live in the gallery bucket as "<tenant_id>/<key>-after.jpg"
-- (+ optional "-before"); a caption row is keyed by the same tenant id + key.
create table public.gallery_captions (
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  key text not null check (key ~ '^[A-Za-z0-9_-]{1,40}$'),
  caption text not null check (char_length(caption) between 1 and 120),
  updated_at timestamptz not null default now(),
  primary key (tenant_id, key)
);

alter table public.gallery_captions enable row level security;

create policy "public read gallery captions" on public.gallery_captions
  for select using (true);

create policy "owners manage gallery captions" on public.gallery_captions
  for all to authenticated
  using (public.is_tenant_owner(tenant_id))
  with check (public.is_tenant_owner(tenant_id));
