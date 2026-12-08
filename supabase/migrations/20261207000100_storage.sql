-- Storage buckets. Every file path starts with the tenant id: "<tenant_id>/<file>".
--   branding      public   logos, favicons          (owners write)
--   gallery       public   before/after photos      (owners write)
--   quote-photos  private  customer photos for quotes (anyone uploads, owners read)

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('branding', 'branding', true, 2097152, array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']),
  ('gallery', 'gallery', true, 5242880, array['image/png', 'image/jpeg', 'image/webp']),
  ('quote-photos', 'quote-photos', false, 8388608, array['image/png', 'image/jpeg', 'image/webp', 'image/heic'])
on conflict (id) do nothing;

-- Folder name → tenant id (null if the folder is not a uuid).
create or replace function public.storage_tenant(p_name text) returns uuid
language plpgsql immutable as $$
begin
  return (storage.foldername(p_name))[1]::uuid;
exception when others then
  return null;
end $$;

grant execute on function public.storage_tenant(text) to anon, authenticated;

create policy "owners write branding and gallery"
  on storage.objects for all to authenticated
  using (bucket_id in ('branding', 'gallery') and public.is_tenant_member(public.storage_tenant(name)))
  with check (bucket_id in ('branding', 'gallery') and public.is_tenant_member(public.storage_tenant(name)));

create policy "anyone uploads quote photos to an active tenant"
  on storage.objects for insert to anon, authenticated
  with check (
    bucket_id = 'quote-photos'
    and exists (select 1 from public.tenants t where t.id = public.storage_tenant(name) and t.is_active)
  );

create policy "owners read quote photos"
  on storage.objects for select to authenticated
  using (bucket_id = 'quote-photos' and public.is_tenant_member(public.storage_tenant(name)));
