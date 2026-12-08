alter table public.quote_requests
  add column service_id uuid references public.services(id),
  add column public_token uuid not null default gen_random_uuid() unique,
  add column booking_id uuid references public.bookings(id),
  add column quoted_at timestamptz;

create function public.insert_day_booking(
  p_tenant uuid, p_service_id uuid, p_customer uuid, p_start_date date, p_days int, p_price numeric, p_note text
) returns table (out_booking_id uuid, out_token uuid)
language plpgsql security definer set search_path = public as $$
declare
  t public.tenants;
  v_capacity int;
  v_max_ahead int;
  v_days date[];
  v_full date;
begin
  select * into t from public.tenants where id = p_tenant and is_active;
  if t.id is null then raise exception 'tenant_not_found'; end if;
  if t.config->'booking'->>'mode' <> 'day_capacity' then raise exception 'wrong_booking_mode'; end if;
  if not exists (
    select 1 from public.services
    where id = p_service_id and tenant_id = t.id and is_active and duration_days is not null
  ) then
    raise exception 'service_not_found';
  end if;
  if p_days is null or p_days < 1 or p_days > 30 then raise exception 'invalid_days'; end if;

  v_capacity := (t.config->'booking'->>'capacityPerDay')::int;
  v_max_ahead := coalesce((t.config->'booking'->>'maxDaysAhead')::int, 60);
  if p_start_date < public.tenant_today(t.id) or p_start_date > public.tenant_today(t.id) + v_max_ahead then
    raise exception 'date_out_of_range';
  end if;
  if p_start_date = public.tenant_today(t.id)
     and (now() at time zone coalesce(t.config->>'timezone', 'Europe/Sarajevo'))::time
         >= coalesce(t.config->'booking'->>'dropOffTime', '08:00')::time then
    raise exception 'too_late';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('day_booking:' || t.id::text, 0));

  v_days := array(select public.occupied_days(t.id, p_start_date, p_days));
  if coalesce(array_length(v_days, 1), 0) < p_days then raise exception 'day_closed'; end if;

  select d into v_full
  from unnest(v_days) as d
  where (
    select count(*) from public.bookings b
    cross join lateral public.occupied_days(b.tenant_id, b.start_date, b.days) as od(day)
    where b.tenant_id = t.id and b.start_date is not null
      and b.status not in ('cancelled', 'no_show')
      and b.start_date between p_start_date - 60 and d
      and od.day = d
  ) >= v_capacity
  limit 1;
  if v_full is not null then raise exception 'day_full: %', v_full; end if;

  return query
  insert into public.bookings (tenant_id, service_id, customer_id, start_date, days, price, customer_note)
  values (t.id, p_service_id, p_customer, p_start_date, p_days, p_price, coalesce(p_note, ''))
  returning id, bookings.public_token;
end $$;

revoke execute on function public.insert_day_booking(uuid, uuid, uuid, date, int, numeric, text) from public, anon, authenticated;

create or replace function public.create_day_booking(
  p_slug text, p_service_id uuid, p_start_date date,
  p_name text, p_phone text, p_email text default null, p_note text default ''
) returns table (booking_id uuid, public_token uuid)
language plpgsql security definer set search_path = public as $$
declare
  t public.tenants;
  s public.services;
  v_customer uuid;
begin
  t := public.tenant_by_slug(p_slug);
  if t.id is null then raise exception 'tenant_not_found'; end if;
  if t.config->'booking'->>'mode' <> 'day_capacity' then raise exception 'wrong_booking_mode'; end if;

  select * into s from public.services
  where id = p_service_id and tenant_id = t.id and is_active and duration_days is not null;
  if s.id is null then raise exception 'service_not_found'; end if;

  v_customer := public.upsert_customer(t.id, p_name, p_phone, p_email);
  return query
  select h.out_booking_id, h.out_token
  from public.insert_day_booking(t.id, s.id, v_customer, p_start_date, s.duration_days, null, p_note) h;
end $$;

create function public.get_quote_offer(p_token uuid)
returns table (
  tenant_slug text, service_name text, quoted_price numeric, quoted_days int,
  vehicle text, status quote_status, start_date date, customer_name text
)
language sql stable security definer set search_path = public as $$
  select t.slug, s.name, q.quoted_price, q.quoted_days, q.vehicle, q.status, b.start_date, c.name
  from public.quote_requests q
  join public.tenants t on t.id = q.tenant_id and t.is_active
  join public.customers c on c.id = q.customer_id
  left join public.services s on s.id = q.service_id
  left join public.bookings b on b.id = q.booking_id
  where q.public_token = p_token;
$$;

create function public.create_day_booking_from_quote(p_token uuid, p_start_date date)
returns table (booking_id uuid, booking_token uuid)
language plpgsql security definer set search_path = public as $$
declare
  q public.quote_requests;
  v_id uuid;
  v_token uuid;
begin
  select * into q from public.quote_requests qr where qr.public_token = p_token for update;
  if q.id is null then raise exception 'quote_not_found'; end if;
  if q.status <> 'quoted' or q.service_id is null or q.quoted_days is null then raise exception 'quote_not_open'; end if;

  select h.out_booking_id, h.out_token into v_id, v_token
  from public.insert_day_booking(q.tenant_id, q.service_id, q.customer_id, p_start_date, q.quoted_days, q.quoted_price, q.message) h;

  update public.quote_requests set status = 'accepted', booking_id = v_id where id = q.id;
  return query select v_id, v_token;
end $$;

grant execute on function public.get_quote_offer(uuid) to anon, authenticated;
grant execute on function public.create_day_booking_from_quote(uuid, date) to anon, authenticated;
