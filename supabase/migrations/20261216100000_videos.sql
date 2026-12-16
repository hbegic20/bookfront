insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('videos', 'videos', true, 52428800, array['video/mp4', 'video/webm', 'video/quicktime', 'image/jpeg'])
on conflict (id) do nothing;

create policy "owners write videos"
  on storage.objects for all to authenticated
  using (bucket_id = 'videos' and public.is_tenant_owner(public.storage_tenant(name)))
  with check (bucket_id = 'videos' and public.is_tenant_owner(public.storage_tenant(name)));

create table public.videos (
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  key text not null check (key ~ '^[A-Za-z0-9_-]{1,40}$'),
  file_ext text not null check (file_ext in ('mp4', 'webm', 'mov')),
  caption text not null default '' check (char_length(caption) <= 120),
  width int not null check (width between 1 and 10000),
  height int not null check (height between 1 and 10000),
  sort int not null default 0,
  created_at timestamptz not null default now(),
  primary key (tenant_id, key)
);

create index videos_tenant_sort on public.videos (tenant_id, sort);

alter table public.videos enable row level security;

create policy "public read videos" on public.videos
  for select using (true);

create policy "owners manage videos" on public.videos
  for all to authenticated
  using (public.is_tenant_owner(tenant_id))
  with check (public.is_tenant_owner(tenant_id));
