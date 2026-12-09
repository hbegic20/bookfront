create function public.is_tenant_owner(p_tenant uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.tenant_members m
    where m.tenant_id = p_tenant and m.user_id = auth.uid() and m.role = 'owner'
  );
$$;

grant execute on function public.is_tenant_owner(uuid) to authenticated;

drop policy "members update own tenant" on public.tenants;
create policy "owners update own tenant" on public.tenants
  for update using (public.is_tenant_owner(id)) with check (public.is_tenant_owner(id));
