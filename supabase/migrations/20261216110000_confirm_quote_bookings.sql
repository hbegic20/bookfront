create or replace function public.create_day_booking_from_quote(p_token uuid, p_start_date date)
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

  update public.bookings set status = 'confirmed' where id = v_id;
  update public.quote_requests set status = 'accepted', booking_id = v_id where id = q.id;
  return query select v_id, v_token;
end $$;
