drop function public.get_booking_status(uuid);

create function public.get_booking_status(p_token uuid)
returns table (
  tenant_slug text, service_name text, status booking_status,
  start_date date, days int, starts_at timestamptz, ends_at timestamptz, drop_off_time time
)
language sql stable security definer set search_path = public as $$
  select t.slug, s.name, b.status, b.start_date, b.days, b.starts_at, b.ends_at, b.drop_off_time
  from public.bookings b
  join public.tenants t on t.id = b.tenant_id and t.is_active
  join public.services s on s.id = b.service_id
  where b.public_token = p_token;
$$;

revoke execute on function public.get_booking_status(uuid) from public;
grant execute on function public.get_booking_status(uuid) to anon, authenticated;
