begin;

insert into public.customers (id, tenant_id, name, phone)
values ('d1000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'Quote Test', '061777777');
insert into public.quote_requests (tenant_id, customer_id, status, service_id, quoted_price, quoted_days, public_token)
values ('11111111-1111-4111-8111-111111111111', 'd1000000-0000-4000-8000-000000000001', 'quoted',
        'a1000000-0000-4000-8000-000000000002', 450, 2, 'e1000000-0000-4000-8000-000000000001');

set local role service_role;

do $$
declare
  wed date := date_trunc('week', current_date + 7)::date + 2;
  t10 timestamptz := ((date_trunc('week', current_date + 7)::date + 2) + time '10:00') at time zone 'Europe/Sarajevo';
  hair uuid := 'b1000000-0000-4000-8000-000000000001';
  barber1 uuid := 'c1000000-0000-4000-8000-000000000001';
  barber2 uuid := 'c1000000-0000-4000-8000-000000000002';
  headliner uuid := 'a1000000-0000-4000-8000-000000000001';
  n int;
  tok uuid;
  st text;
  dt time;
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
  set local role anon;
  select count(*) into n from public.bookings;
  if n <> 0 then raise exception 'FAIL: anon can see % bookings', n; end if;
  select count(*) into n from public.customers;
  if n <> 0 then raise exception 'FAIL: anon can see % customers', n; end if;

  -- 6. Quote photos must be in the tenant's own folder
  set local role service_role;
  begin
    perform public.create_quote_request('msdesign', 'Lejla', '061555555', null, '', '',
      array['22222222-2222-4222-8222-222222222222/a.jpg']);
    raise exception 'FAIL: photo from another tenant folder was accepted';
  exception when others then
    if sqlerrm <> 'invalid_photo_path' then raise exception 'FAIL: expected invalid_photo_path, got %', sqlerrm; end if;
  end;

  -- 7. Booking from a quote uses the quoted days, and the link works only once
  set local role anon;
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

  -- 9. Only the server may create bookings and quotes
  begin
    perform public.create_day_booking('msdesign', headliner, wed + 1, 'Bot', '06100099');
    raise exception 'FAIL: anon could call create_day_booking';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.create_quote_request('msdesign', 'Bot', '06100099');
    raise exception 'FAIL: anon could call create_quote_request';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.take_rate_limit('x', 1, 60);
    raise exception 'FAIL: anon could call take_rate_limit';
  exception when insufficient_privilege then null;
  end;

  -- 10. One phone number can send at most 5 requests a day
  set local role service_role;
  for i in 1..5 loop
    perform public.create_quote_request('msdesign', 'Spammer', '061444444', null, '', 'Quote ' || i);
  end loop;
  begin
    perform public.create_quote_request('msdesign', 'Spammer', '061 444 444', null, '', 'Quote 6');
    raise exception 'FAIL: 6th request from one phone was accepted';
  exception when others then
    if sqlerrm <> 'too_many_requests' then raise exception 'FAIL: expected too_many_requests, got %', sqlerrm; end if;
  end;

  -- 11. A business takes at most 30 public requests per hour
  n := 0;
  for i in 1..40 loop
    begin
      perform public.create_quote_request('msdesign', 'Flood ' || i, '06200' || lpad(i::text, 4, '0'));
    exception when others then
      if sqlerrm <> 'too_many_requests' then raise exception 'FAIL: expected too_many_requests, got %', sqlerrm; end if;
      n := i;
      exit;
    end;
  end loop;
  if n = 0 then raise exception 'FAIL: 40 requests in an hour were all accepted'; end if;
  if (select count(*) from public.bookings b where b.tenant_id = '11111111-1111-4111-8111-111111111111'
        and b.created_at > now() - interval '1 hour')
     + (select count(*) from public.quote_requests q where q.tenant_id = '11111111-1111-4111-8111-111111111111'
        and q.created_at > now() - interval '1 hour') <> 30 then
    raise exception 'FAIL: flood cap did not stop at 30';
  end if;
  perform public.create_slot_booking('ostrica', hair, barber2, t10 + interval '60 minutes', 'Other shop', '06200001');

  -- 12. Quote photos are uploaded only through signed links from the server
  set local role anon;
  begin
    insert into storage.objects (bucket_id, name) values ('quote-photos', '11111111-1111-4111-8111-111111111111/bot.jpg');
    raise exception 'FAIL: anon uploaded a quote photo without a signed link';
  exception when insufficient_privilege then null;
  end;
  set local role service_role;

  -- 13. The per-client rate limit counts hits inside a window
  if not public.take_rate_limit('test:client', 2, 3600) then raise exception 'FAIL: 1st hit refused'; end if;
  if not public.take_rate_limit('test:client', 2, 3600) then raise exception 'FAIL: 2nd hit refused'; end if;
  if public.take_rate_limit('test:client', 2, 3600) then raise exception 'FAIL: 3rd hit allowed'; end if;

  -- 14. The status page shows status and the booking's own drop-off time to whoever has the link
  set local role service_role;
  select public_token into tok from public.bookings
  where tenant_id = '11111111-1111-4111-8111-111111111111' and start_date = wed limit 1;
  update public.bookings set status = 'ready', drop_off_time = '09:30' where public_token = tok;
  set local role anon;
  select status::text, drop_off_time into st, dt from public.get_booking_status(tok);
  if st <> 'ready' or dt <> '09:30' then raise exception 'FAIL: status page got % / %', st, dt; end if;
  select count(*) into n from public.get_booking_status(gen_random_uuid());
  if n <> 0 then raise exception 'FAIL: unknown token returned a booking'; end if;

  raise notice 'All booking rules passed';
end $$;

rollback;
