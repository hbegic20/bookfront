begin;

insert into auth.users (id, instance_id, aud, role, email)
values
  ('f2000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'video-owner@example.test'),
  ('f2000000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'video-staff@example.test');
insert into public.tenant_members (tenant_id, user_id, role) values
  ('11111111-1111-4111-8111-111111111111', 'f2000000-0000-4000-8000-000000000001', 'owner'),
  ('11111111-1111-4111-8111-111111111111', 'f2000000-0000-4000-8000-000000000002', 'staff');

do $$
declare
  ms uuid := '11111111-1111-4111-8111-111111111111';
  ostrica uuid := '22222222-2222-4222-8222-222222222222';
  n int;
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"f2000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
  insert into public.videos (tenant_id, key, file_ext, caption, width, height, sort) values (ms, 'test-1', 'mp4', 'Golf 7', 1080, 1920, 0);
  update public.videos set caption = 'Golf 7 – nebo', sort = 1 where tenant_id = ms and key = 'test-1';

  begin
    insert into public.videos (tenant_id, key, file_ext, width, height) values (ostrica, 'test-1', 'mp4', 1080, 1920);
    raise exception 'FAIL: owner added a video for another tenant';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.videos (tenant_id, key, file_ext, width, height) values (ms, '../x', 'mp4', 1080, 1920);
    raise exception 'FAIL: bad key accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.videos (tenant_id, key, file_ext, width, height) values (ms, 'test-2', 'exe', 1080, 1920);
    raise exception 'FAIL: bad file type accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.videos (tenant_id, key, file_ext, width, height) values (ms, 'test-2', 'mp4', 0, 1920);
    raise exception 'FAIL: zero width accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.videos (tenant_id, key, file_ext, caption, width, height) values (ms, 'test-2', 'mp4', repeat('x', 121), 1080, 1920);
    raise exception 'FAIL: overlong caption accepted';
  exception when check_violation then null;
  end;

  perform set_config('request.jwt.claims', '{"sub":"f2000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
  begin
    insert into public.videos (tenant_id, key, file_ext, width, height) values (ms, 'test-3', 'mp4', 1080, 1920);
    raise exception 'FAIL: staff added a video';
  exception when insufficient_privilege then null;
  end;
  update public.videos set caption = 'hacked' where tenant_id = ms and key = 'test-1';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: staff changed a video'; end if;

  set local role anon;
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  select count(*) into n from public.videos where tenant_id = ms and key = 'test-1' and caption = 'Golf 7 – nebo';
  if n <> 1 then raise exception 'FAIL: anon could not read the video'; end if;
  begin
    insert into public.videos (tenant_id, key, file_ext, width, height) values (ms, 'test-4', 'mp4', 1080, 1920);
    raise exception 'FAIL: anon added a video';
  exception when insufficient_privilege then null;
  end;
  delete from public.videos where tenant_id = ms;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: anon deleted videos'; end if;

  raise notice 'All video rules passed';
end $$;

rollback;
