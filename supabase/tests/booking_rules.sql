-- Booking rules, checked against the real database. Runs after `supabase db reset` (needs seed.sql).
-- Everything happens in one transaction that is rolled back, so it leaves no data behind.
-- Run: psql "$DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/booking_rules.sql

begin;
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

  raise notice 'All booking rules passed';
end $$;

rollback;
