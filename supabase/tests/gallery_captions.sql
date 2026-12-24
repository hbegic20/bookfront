begin;

insert into auth.users (id, instance_id, aud, role, email)
values
  ('f1000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'owner-test@example.test'),
  ('f1000000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'staff-test@example.test');
insert into public.tenant_members (tenant_id, user_id, role) values
  ('11111111-1111-4111-8111-111111111111', 'f1000000-0000-4000-8000-000000000001', 'owner'),
  ('11111111-1111-4111-8111-111111111111', 'f1000000-0000-4000-8000-000000000002', 'staff');

do $$
declare
  ms uuid := '11111111-1111-4111-8111-111111111111';
  ostrica uuid := '22222222-2222-4222-8222-222222222222';
  n int;
begin
  -- 1. The owner writes captions for their own tenant
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"f1000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
  insert into public.gallery_captions (tenant_id, key, caption) values (ms, 'test-1', 'Golf 7 – presvlačenje sjedišta');
  update public.gallery_captions set caption = 'Golf 7' where tenant_id = ms and key = 'test-1';

  -- 2. …but not for another tenant
  begin
    insert into public.gallery_captions (tenant_id, key, caption) values (ostrica, 'test-1', 'x');
    raise exception 'FAIL: owner wrote a caption for another tenant';
  exception when insufficient_privilege then null;
  end;

  -- 3. Bad keys and empty or overlong captions are refused
  begin
    insert into public.gallery_captions (tenant_id, key, caption) values (ms, '../x', 'x');
    raise exception 'FAIL: bad key accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.gallery_captions (tenant_id, key, caption) values (ms, 'test-2', repeat('x', 121));
    raise exception 'FAIL: overlong caption accepted';
  exception when check_violation then null;
  end;

  begin
    insert into public.gallery_captions (tenant_id, key, caption) values (ms, 'test-2', '');
    raise exception 'FAIL: empty caption accepted';
  exception when check_violation then null;
  end;

  -- 4. Car, service and duration can stand without a caption
  insert into public.gallery_captions (tenant_id, key, car, service, duration) values (ms, 'test-5', 'Golf 7', 'Presvlačenje sjedišta', '3 dana');
  begin
    insert into public.gallery_captions (tenant_id, key, car) values (ms, 'test-6', repeat('x', 61));
    raise exception 'FAIL: overlong car accepted';
  exception when check_violation then null;
  end;

  -- 5. Staff cannot write captions
  perform set_config('request.jwt.claims', '{"sub":"f1000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
  begin
    insert into public.gallery_captions (tenant_id, key, caption) values (ms, 'test-3', 'x');
    raise exception 'FAIL: staff wrote a caption';
  exception when insufficient_privilege then null;
  end;
  update public.gallery_captions set caption = 'hacked' where tenant_id = ms and key = 'test-1';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: staff changed a caption'; end if;

  -- 6. Anyone can read captions, nobody anonymous can write
  set local role anon;
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  select count(*) into n from public.gallery_captions where tenant_id = ms and key = 'test-1' and caption = 'Golf 7';
  if n <> 1 then raise exception 'FAIL: anon could not read the caption'; end if;
  begin
    insert into public.gallery_captions (tenant_id, key, caption) values (ms, 'test-4', 'x');
    raise exception 'FAIL: anon wrote a caption';
  exception when insufficient_privilege then null;
  end;
  delete from public.gallery_captions where tenant_id = ms;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: anon deleted captions'; end if;

  raise notice 'All gallery caption rules passed';
end $$;

rollback;
