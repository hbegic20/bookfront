create table public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits int not null default 0,
  primary key (key, window_start)
);
create index rate_limits_window_start_idx on public.rate_limits (window_start);
alter table public.rate_limits enable row level security;

create function public.take_rate_limit(p_key text, p_max int, p_window_seconds int)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_window timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_hits int;
begin
  delete from public.rate_limits where window_start < now() - interval '1 day';
  insert into public.rate_limits (key, window_start, hits) values (p_key, v_window, 1)
  on conflict (key, window_start) do update set hits = public.rate_limits.hits + 1
  returning hits into v_hits;
  return v_hits <= p_max;
end $$;

create or replace function public.check_public_limits(p_tenant uuid, p_phone text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_customer uuid;
  v_recent int;
begin
  perform pg_advisory_xact_lock(hashtextextended('public_limits:' || p_tenant::text, 0));

  select
    (select count(*) from public.bookings b
     where b.tenant_id = p_tenant and b.created_at > now() - interval '1 hour' and b.status <> 'cancelled')
    + (select count(*) from public.quote_requests q
       where q.tenant_id = p_tenant and q.created_at > now() - interval '1 hour')
  into v_recent;
  if v_recent >= 30 then raise exception 'too_many_requests'; end if;

  select id into v_customer from public.customers where tenant_id = p_tenant and phone = p_phone;
  if v_customer is null then return; end if;
  select
    (select count(*) from public.bookings b
     where b.customer_id = v_customer and b.created_at > now() - interval '24 hours' and b.status <> 'cancelled')
    + (select count(*) from public.quote_requests q
       where q.customer_id = v_customer and q.created_at > now() - interval '24 hours')
  into v_recent;
  if v_recent >= 5 then raise exception 'too_many_requests'; end if;
end $$;

create or replace function public.upsert_customer(p_tenant uuid, p_name text, p_phone text, p_email text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_phone text := regexp_replace(coalesce(p_phone, ''), '[^0-9+]', '', 'g');
begin
  if length(trim(coalesce(p_name, ''))) < 2 then raise exception 'invalid_name'; end if;
  if length(v_phone) < 6 then raise exception 'invalid_phone'; end if;
  perform public.check_public_limits(p_tenant, v_phone);
  insert into public.customers (tenant_id, name, phone, email)
  values (p_tenant, trim(p_name), v_phone, nullif(trim(coalesce(p_email, '')), ''))
  on conflict (tenant_id, phone) do update
    set name = excluded.name, email = coalesce(excluded.email, public.customers.email)
  returning id into v_id;
  return v_id;
end $$;

revoke execute on function public.take_rate_limit(text, int, int) from public, anon, authenticated;
revoke execute on function public.check_public_limits(uuid, text) from public, anon, authenticated;
revoke execute on function public.upsert_customer(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.take_rate_limit(text, int, int) to service_role;

revoke execute on function public.create_day_booking(text, uuid, date, text, text, text, text) from anon, authenticated;
revoke execute on function public.create_slot_booking(text, uuid, uuid, timestamptz, text, text, text, text) from anon, authenticated;
revoke execute on function public.create_quote_request(text, text, text, text, text, text, text[]) from anon, authenticated;
grant execute on function public.create_day_booking(text, uuid, date, text, text, text, text) to service_role;
grant execute on function public.create_slot_booking(text, uuid, uuid, timestamptz, text, text, text, text) to service_role;
grant execute on function public.create_quote_request(text, text, text, text, text, text, text[]) to service_role;
