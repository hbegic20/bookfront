begin;

insert into public.customers (id, tenant_id, name, phone)
values ('d1000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'Quote Test', '061777777');
insert into public.quote_requests (tenant_id, customer_id, status, service_id, quoted_price, quoted_days, public_token)
values ('11111111-1111-4111-8111-111111111111', 'd1000000-0000-4000-8000-000000000001', 'quoted',
        'a1000000-0000-4000-8000-000000000002', 450, 2, 'e1000000-0000-4000-8000-000000000001');

set local role anon;

do $$
declare
  wed date := date_trunc('week', current_date + 7)::date + 2;
  t10 timestamptz := ((date_trunc('week', current_date + 7)::date + 2) + time '10:00') at time zone 'Europe/Sarajevo';
  hair uuid := 'b1000000-0000-4000-8000-000000000001';
  barber1 uuid := 'c1000000-0000-4000-8000-000000000001';
  barber2 uuid := 'c1000000-0000-4000-8000-000000000002';
  headliner uuid := 'a1000000-0000-4000-8000-000000000001';
  n int;
begin
  -- 1. Day capacity: 4 cars fit, the 5th is refused
  for i in 1..4 loop
    perform public.create_day_booking('msdesign', headliner, wed, 'Test ' || i, '0610000' || i);
  end loop;
  begin
    perform public.create_day_booking('msdesign', headliner, wed, 'Test 5', '06100005');
    raise exception 'FAIL: 5th car on a full day was accepted';
  exception when others then
    if sqlerrm not like 'day_full%' then raise exception 'FAIL: expected day_full, got %', sqlerrm; end if;
  end;

  select used into n from public.get_day_usage('msdesign', wed, wed);
  if n <> 4 then raise exception 'FAIL: expected 4 cars on %, got %', wed, n; end if;

  -- 2. Closed day (Sunday)
  begin
    perform public.create_day_booking('msdesign', headliner, wed + 4, 'Test', '06100009');
    raise exception 'FAIL: booking on Sunday was accepted';
  exception when others then
    if sqlerrm <> 'day_closed' then raise exception 'FAIL: expected day_closed, got %', sqlerrm; end if;
  end;

  -- 3. Time slots: no double booking of the same barber, other barber is fine
  perform public.create_slot_booking('ostrica', hair, barber1, t10, 'Tarik', '061111111');
  begin
    perform public.create_slot_booking('ostrica', hair, barber1, t10 + interval '15 minutes', 'Emir', '061111112');
    raise exception 'FAIL: overlapping slot was accepted';
  exception when others then
    if sqlerrm <> 'slot_taken' then raise exception 'FAIL: expected slot_taken, got %', sqlerrm; end if;
  end;
  perform public.create_slot_booking('ostrica', hair, barber1, t10 + interval '30 minutes', 'Emir', '061111112');
  perform public.create_slot_booking('ostrica', hair, barber2, t10, 'Haris', '061111113');

  -- 4. Lunch break 13:00–14:00
  begin
    perform public.create_slot_booking('ostrica', hair, barber1, t10 + interval '165 minutes', 'X', '061111114');
    raise exception 'FAIL: slot running into lunch break was accepted';
  exception when others then
    if sqlerrm <> 'outside_working_hours' then raise exception 'FAIL: expected outside_working_hours, got %', sqlerrm; end if;
  end;

  -- 5. Customers cannot read private tables
  select count(*) into n from public.bookings;
  if n <> 0 then raise exception 'FAIL: anon can see % bookings', n; end if;
  select count(*) into n from public.customers;
  if n <> 0 then raise exception 'FAIL: anon can see % customers', n; end if;

  -- 6. Quote photos must be in the tenant's own folder
  begin
    perform public.create_quote_request('msdesign', 'Lejla', '061555555', null, '', '',
      array['22222222-2222-4222-8222-222222222222/a.jpg']);
    raise exception 'FAIL: photo from another tenant folder was accepted';
  exception when others then
    if sqlerrm <> 'invalid_photo_path' then raise exception 'FAIL: expected invalid_photo_path, got %', sqlerrm; end if;
  end;

  -- 7. Booking from a quote uses the quoted days, and the link works only once
  select quoted_days into n from public.get_quote_offer('e1000000-0000-4000-8000-000000000001');
  if n <> 2 then raise exception 'FAIL: expected a 2-day offer, got %', n; end if;
  perform public.create_day_booking_from_quote('e1000000-0000-4000-8000-000000000001', wed + 1);
  select used into n from public.get_day_usage('msdesign', wed + 2, wed + 2);
  if n <> 1 then raise exception 'FAIL: quoted job should also occupy the next day, usage %', n; end if;
  if (select status from public.get_quote_offer('e1000000-0000-4000-8000-000000000001')) <> 'accepted' then
    raise exception 'FAIL: quote was not marked accepted';
  end if;
  if (select b.status from public.bookings b join public.quote_requests q on q.booking_id = b.id
      where q.public_token = 'e1000000-0000-4000-8000-000000000001') <> 'confirmed' then
    raise exception 'FAIL: booking from an accepted offer should start confirmed';
  end if;
  begin
    perform public.create_day_booking_from_quote('e1000000-0000-4000-8000-000000000001', wed + 1);
    raise exception 'FAIL: a quote link was used twice';
  exception when others then
    if sqlerrm <> 'quote_not_open' then raise exception 'FAIL: expected quote_not_open, got %', sqlerrm; end if;
  end;

  -- 8. The internal booking helper is not callable by the public
  begin
    perform public.insert_day_booking('11111111-1111-4111-8111-111111111111', headliner,
      'd1000000-0000-4000-8000-000000000001', wed + 1, 1, null, '');
    raise exception 'FAIL: anon could call insert_day_booking';
  exception when insufficient_privilege then null;
  end;

  raise notice 'All booking rules passed';
end $$;

rollback;
