create or replace function public.create_day_booking(
  p_slug text, p_service_id uuid, p_start_date date,
  p_name text, p_phone text, p_email text default null, p_note text default ''
) returns table (booking_id uuid, public_token uuid)
language plpgsql security definer set search_path = public as $$
declare
  t public.tenants;
  s public.services;
  v_capacity int;
  v_max_ahead int;
  v_days date[];
  v_full date;
  v_customer uuid;
begin
  t := public.tenant_by_slug(p_slug);
  if t.id is null then raise exception 'tenant_not_found'; end if;
  if t.config->'booking'->>'mode' <> 'day_capacity' then raise exception 'wrong_booking_mode'; end if;

  select * into s from public.services
  where id = p_service_id and tenant_id = t.id and is_active and duration_days is not null;
  if s.id is null then raise exception 'service_not_found'; end if;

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

  v_days := array(select public.occupied_days(t.id, p_start_date, s.duration_days));
  if coalesce(array_length(v_days, 1), 0) < s.duration_days then raise exception 'day_closed'; end if;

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

  v_customer := public.upsert_customer(t.id, p_name, p_phone, p_email);

  return query
  insert into public.bookings (tenant_id, service_id, customer_id, start_date, days, customer_note)
  values (t.id, s.id, v_customer, p_start_date, s.duration_days, coalesce(p_note, ''))
  returning id, bookings.public_token;
end $$;
