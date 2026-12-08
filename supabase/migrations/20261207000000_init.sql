-- =====================================================================
-- Multi-tenant booking platform: schema, row level security, public RPCs
-- =====================================================================
-- Rules:
--   * every table has tenant_id
--   * customers (anon) never touch tables directly: they read public
--     catalogue tables and write only through the security definer
--     functions at the bottom, which re-check availability atomically
--   * owners/staff (authenticated) get full access to their tenant via
--     tenant_members + is_tenant_member()
-- =====================================================================

create extension if not exists btree_gist;

create type booking_status as enum ('pending', 'confirmed', 'in_progress', 'ready', 'completed', 'cancelled', 'no_show');
create type quote_status as enum ('new', 'quoted', 'accepted', 'declined');
create type member_role as enum ('owner', 'staff');

-- ---------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------

create table public.tenants (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]([a-z0-9-]{0,38}[a-z0-9])?$'),
  -- Validated in the app with src/lib/tenant/schema.ts (Zod).
  -- The DB only relies on config->'booking' and config->>'timezone'.
  config jsonb not null check (config->'booking'->>'mode' in ('day_capacity', 'time_slots')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.tenant_domains (
  domain text primary key check (domain = lower(domain)),
  tenant_id uuid not null references public.tenants(id) on delete cascade
);

create table public.tenant_members (
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role member_role not null default 'owner',
  primary key (tenant_id, user_id)
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  description text not null default '',
  price_from numeric(10, 2),
  price_to numeric(10, 2),
  duration_minutes int check (duration_minutes between 5 and 600),  -- time_slots
  duration_days int check (duration_days between 1 and 30),          -- day_capacity
  sort int not null default 0,
  is_active boolean not null default true,
  check (duration_minutes is not null or duration_days is not null)
);

create table public.staff (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  bio text not null default '',
  photo_path text,
  sort int not null default 0,
  is_active boolean not null default true
);

-- staff_id null = opening hours of the whole shop
create table public.working_hours (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  staff_id uuid references public.staff(id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6), -- 0 = Sunday
  opens time not null,
  closes time not null,
  check (opens < closes)
);

-- staff_id null = whole shop closed (holiday, vacation)
create table public.closures (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  staff_id uuid references public.staff(id) on delete cascade,
  date_from date not null,
  date_to date not null,
  reason text not null default '',
  check (date_from <= date_to)
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  phone text not null,
  email text,
  created_at timestamptz not null default now(),
  unique (tenant_id, phone)
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  service_id uuid not null references public.services(id),
  staff_id uuid references public.staff(id),
  customer_id uuid not null references public.customers(id),
  -- day_capacity
  start_date date,
  days int check (days between 1 and 30),
  -- time_slots
  starts_at timestamptz,
  ends_at timestamptz,
  status booking_status not null default 'pending',
  customer_note text not null default '',
  internal_note text not null default '',
  price numeric(10, 2),
  public_token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (start_date is not null and days is not null and starts_at is null and ends_at is null)
    or (start_date is null and days is null and starts_at is not null and ends_at > starts_at and staff_id is not null)
  ),
  -- The database itself refuses two overlapping appointments for the same person.
  constraint no_overlapping_slots exclude using gist (
    staff_id with =,
    tstzrange(starts_at, ends_at) with &&
  ) where (starts_at is not null and status not in ('cancelled', 'no_show'))
);

create table public.quote_requests (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  customer_id uuid not null references public.customers(id),
  vehicle text not null default '',
  message text not null default '',
  photo_paths text[] not null default '{}',
  status quote_status not null default 'new',
  quoted_price numeric(10, 2),
  quoted_days int,
  created_at timestamptz not null default now()
);

create index on public.services (tenant_id);
create index on public.staff (tenant_id);
create index on public.working_hours (tenant_id, weekday);
create index on public.closures (tenant_id, date_from, date_to);
create index on public.bookings (tenant_id, start_date);
create index on public.bookings (tenant_id, starts_at);
create index on public.quote_requests (tenant_id, status);

create function public.touch_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger bookings_touch before update on public.bookings
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------

create function public.is_tenant_member(p_tenant uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.tenant_members m
    where m.tenant_id = p_tenant and m.user_id = auth.uid()
  );
$$;

create function public.tenant_by_slug(p_slug text) returns public.tenants
language sql stable security definer set search_path = public as $$
  select t.* from public.tenants t where t.slug = p_slug and t.is_active;
$$;

create function public.tenant_today(p_tenant uuid) returns date
language sql stable security definer set search_path = public as $$
  select (now() at time zone coalesce(t.config->>'timezone', 'Europe/Sarajevo'))::date
  from public.tenants t where t.id = p_tenant;
$$;

-- Same rule as isOpen() in src/lib/booking/day-capacity.ts
create function public.is_open_day(p_tenant uuid, p_day date) returns boolean
language sql stable security definer set search_path = public as $$
  select
    extract(dow from p_day)::int in (
      select jsonb_array_elements_text(t.config->'booking'->'openWeekdays')::int
      from public.tenants t where t.id = p_tenant
    )
    and not exists (
      select 1 from public.closures c
      where c.tenant_id = p_tenant and c.staff_id is null
        and p_day between c.date_from and c.date_to
    );
$$;

-- Same rule as occupiedDays() in src/lib/booking/day-capacity.ts
create function public.occupied_days(p_tenant uuid, p_start date, p_days int) returns setof date
language sql stable security definer set search_path = public as $$
  select d::date
  from generate_series(p_start, p_start + 366, interval '1 day') as d
  where public.is_open_day(p_tenant, p_start)
    and public.is_open_day(p_tenant, d::date)
  order by d
  limit p_days;
$$;

create function public.upsert_customer(p_tenant uuid, p_name text, p_phone text, p_email text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_phone text := regexp_replace(coalesce(p_phone, ''), '[^0-9+]', '', 'g');
begin
  if length(trim(coalesce(p_name, ''))) < 2 then raise exception 'invalid_name'; end if;
  if length(v_phone) < 6 then raise exception 'invalid_phone'; end if;
  insert into public.customers (tenant_id, name, phone, email)
  values (p_tenant, trim(p_name), v_phone, nullif(trim(coalesce(p_email, '')), ''))
  on conflict (tenant_id, phone) do update
    set name = excluded.name, email = coalesce(excluded.email, public.customers.email)
  returning id into v_id;
  return v_id;
end $$;

-- ---------------------------------------------------------------------
-- Public RPCs (anon may call these; they expose no personal data)
-- ---------------------------------------------------------------------

create function public.tenant_slug_for_domain(p_domain text) returns text
language sql stable security definer set search_path = public as $$
  select t.slug from public.tenant_domains d
  join public.tenants t on t.id = d.tenant_id and t.is_active
  where d.domain = lower(p_domain);
$$;

-- Cars per day between two dates (day_capacity). Counts only.
create function public.get_day_usage(p_slug text, p_from date, p_to date)
returns table (day date, used int)
language sql stable security definer set search_path = public as $$
  select od.day, count(*)::int
  from public.bookings b
  join public.tenants t on t.id = b.tenant_id and t.slug = p_slug and t.is_active
  cross join lateral public.occupied_days(b.tenant_id, b.start_date, b.days) as od(day)
  where b.start_date is not null
    and b.status not in ('cancelled', 'no_show')
    and b.start_date between p_from - 60 and p_to
    and od.day between p_from and p_to
  group by od.day
  order by od.day;
$$;

-- Busy time ranges per staff member (time_slots). No customer data.
create function public.get_busy_slots(p_slug text, p_from timestamptz, p_to timestamptz)
returns table (staff_id uuid, starts_at timestamptz, ends_at timestamptz)
language sql stable security definer set search_path = public as $$
  select b.staff_id, b.starts_at, b.ends_at
  from public.bookings b
  join public.tenants t on t.id = b.tenant_id and t.slug = p_slug and t.is_active
  where b.starts_at is not null
    and b.status not in ('cancelled', 'no_show')
    and b.starts_at < p_to and b.ends_at > p_from;
$$;

-- Book a drop-off day. Serialised per tenant, so two people can never take the last spot.
create function public.create_day_booking(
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

  -- One booking at a time per tenant from here until commit.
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

-- Book an appointment with one staff member.
create function public.create_slot_booking(
  p_slug text, p_service_id uuid, p_staff_id uuid, p_starts_at timestamptz,
  p_name text, p_phone text, p_email text default null, p_note text default ''
) returns table (booking_id uuid, public_token uuid)
language plpgsql security definer set search_path = public as $$
declare
  t public.tenants;
  s public.services;
  v_tz text;
  v_local timestamp;
  v_ends timestamptz;
  v_notice int;
  v_max_ahead int;
  v_customer uuid;
begin
  t := public.tenant_by_slug(p_slug);
  if t.id is null then raise exception 'tenant_not_found'; end if;
  if t.config->'booking'->>'mode' <> 'time_slots' then raise exception 'wrong_booking_mode'; end if;

  select * into s from public.services
  where id = p_service_id and tenant_id = t.id and is_active and duration_minutes is not null;
  if s.id is null then raise exception 'service_not_found'; end if;

  if not exists (select 1 from public.staff where id = p_staff_id and tenant_id = t.id and is_active) then
    raise exception 'staff_not_found';
  end if;

  v_tz := coalesce(t.config->>'timezone', 'Europe/Sarajevo');
  v_local := p_starts_at at time zone v_tz;
  v_ends := p_starts_at + make_interval(mins => s.duration_minutes);
  v_notice := coalesce((t.config->'booking'->>'minNoticeMinutes')::int, 60);
  v_max_ahead := coalesce((t.config->'booking'->>'maxDaysAhead')::int, 30);

  if p_starts_at < now() + make_interval(mins => v_notice) then raise exception 'too_late'; end if;
  if v_local::date > public.tenant_today(t.id) + v_max_ahead then raise exception 'date_out_of_range'; end if;

  -- Inside this person's hours for that weekday (fall back to shop hours if they have none).
  if not exists (
    select 1 from public.working_hours w
    where w.tenant_id = t.id
      and w.weekday = extract(dow from v_local)::int
      and (w.staff_id = p_staff_id
           or (w.staff_id is null and not exists (
                 select 1 from public.working_hours x where x.staff_id = p_staff_id)))
      and v_local::time >= w.opens
      and (v_ends at time zone v_tz)::time <= w.closes
      and (v_ends at time zone v_tz)::date = v_local::date
  ) then
    raise exception 'outside_working_hours';
  end if;

  if exists (
    select 1 from public.closures c
    where c.tenant_id = t.id and (c.staff_id is null or c.staff_id = p_staff_id)
      and v_local::date between c.date_from and c.date_to
  ) then
    raise exception 'day_closed';
  end if;

  v_customer := public.upsert_customer(t.id, p_name, p_phone, p_email);

  begin
    return query
    insert into public.bookings (tenant_id, service_id, staff_id, customer_id, starts_at, ends_at, customer_note)
    values (t.id, s.id, p_staff_id, v_customer, p_starts_at, v_ends, coalesce(p_note, ''))
    returning id, bookings.public_token;
  exception when exclusion_violation then
    raise exception 'slot_taken';
  end;
end $$;

create function public.create_quote_request(
  p_slug text, p_name text, p_phone text, p_email text default null,
  p_vehicle text default '', p_message text default '', p_photo_paths text[] default '{}'
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  t public.tenants;
  v_customer uuid;
  v_id uuid;
begin
  t := public.tenant_by_slug(p_slug);
  if t.id is null then raise exception 'tenant_not_found'; end if;
  if coalesce((t.config->'features'->>'quoteRequests')::boolean, false) is not true then
    raise exception 'quotes_disabled';
  end if;
  if coalesce(array_length(p_photo_paths, 1), 0) > 5 then raise exception 'too_many_photos'; end if;
  -- Photos must have been uploaded into this tenant's folder of the quote-photos bucket.
  if exists (select 1 from unnest(p_photo_paths) p where p not like t.id::text || '/%') then
    raise exception 'invalid_photo_path';
  end if;

  v_customer := public.upsert_customer(t.id, p_name, p_phone, p_email);
  insert into public.quote_requests (tenant_id, customer_id, vehicle, message, photo_paths)
  values (t.id, v_customer, left(coalesce(p_vehicle, ''), 200), left(coalesce(p_message, ''), 2000), p_photo_paths)
  returning id into v_id;
  return v_id;
end $$;

-- Public status page: whoever has the link (random token) sees status only.
create function public.get_booking_status(p_token uuid)
returns table (
  tenant_slug text, service_name text, status booking_status,
  start_date date, days int, starts_at timestamptz, ends_at timestamptz
)
language sql stable security definer set search_path = public as $$
  select t.slug, s.name, b.status, b.start_date, b.days, b.starts_at, b.ends_at
  from public.bookings b
  join public.tenants t on t.id = b.tenant_id
  join public.services s on s.id = b.service_id
  where b.public_token = p_token;
$$;

-- ---------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------

alter table public.tenants enable row level security;
alter table public.tenant_domains enable row level security;
alter table public.tenant_members enable row level security;
alter table public.services enable row level security;
alter table public.staff enable row level security;
alter table public.working_hours enable row level security;
alter table public.closures enable row level security;
alter table public.customers enable row level security;
alter table public.bookings enable row level security;
alter table public.quote_requests enable row level security;

-- Public catalogue: anyone can read active tenants and their services, staff, hours, closures.
create policy "public read active tenants" on public.tenants
  for select using (is_active or public.is_tenant_member(id));
create policy "members update own tenant" on public.tenants
  for update using (public.is_tenant_member(id)) with check (public.is_tenant_member(id));

create policy "public read services" on public.services
  for select using (is_active or public.is_tenant_member(tenant_id));
create policy "public read staff" on public.staff
  for select using (is_active or public.is_tenant_member(tenant_id));
create policy "public read hours" on public.working_hours for select using (true);
create policy "public read closures" on public.closures for select using (true);

-- Members manage everything of their own tenant.
create policy "members manage domains" on public.tenant_domains
  for all using (public.is_tenant_member(tenant_id)) with check (public.is_tenant_member(tenant_id));
create policy "members see own memberships" on public.tenant_members
  for select using (user_id = auth.uid());
create policy "members manage services" on public.services
  for all using (public.is_tenant_member(tenant_id)) with check (public.is_tenant_member(tenant_id));
create policy "members manage staff" on public.staff
  for all using (public.is_tenant_member(tenant_id)) with check (public.is_tenant_member(tenant_id));
create policy "members manage hours" on public.working_hours
  for all using (public.is_tenant_member(tenant_id)) with check (public.is_tenant_member(tenant_id));
create policy "members manage closures" on public.closures
  for all using (public.is_tenant_member(tenant_id)) with check (public.is_tenant_member(tenant_id));
create policy "members manage customers" on public.customers
  for all using (public.is_tenant_member(tenant_id)) with check (public.is_tenant_member(tenant_id));
create policy "members manage bookings" on public.bookings
  for all using (public.is_tenant_member(tenant_id)) with check (public.is_tenant_member(tenant_id));
create policy "members manage quotes" on public.quote_requests
  for all using (public.is_tenant_member(tenant_id)) with check (public.is_tenant_member(tenant_id));

-- ---------------------------------------------------------------------
-- Function permissions: helpers are internal, RPCs are public.
-- ---------------------------------------------------------------------

revoke execute on all functions in schema public from public, anon, authenticated;

grant execute on function public.is_tenant_member(uuid) to anon, authenticated;
grant execute on function public.tenant_slug_for_domain(text) to anon, authenticated;
grant execute on function public.get_day_usage(text, date, date) to anon, authenticated;
grant execute on function public.get_busy_slots(text, timestamptz, timestamptz) to anon, authenticated;
grant execute on function public.create_day_booking(text, uuid, date, text, text, text, text) to anon, authenticated;
grant execute on function public.create_slot_booking(text, uuid, uuid, timestamptz, text, text, text, text) to anon, authenticated;
grant execute on function public.create_quote_request(text, text, text, text, text, text, text[]) to anon, authenticated;
grant execute on function public.get_booking_status(uuid) to anon, authenticated;
