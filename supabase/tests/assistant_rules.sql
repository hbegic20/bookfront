begin;

insert into auth.users (id, email) values ('f1000000-0000-4000-8000-000000000001', 'owner@msdesign.test');
insert into public.tenant_members (tenant_id, user_id, role)
values ('11111111-1111-4111-8111-111111111111', 'f1000000-0000-4000-8000-000000000001', 'owner');

insert into public.assistant_conversations (id, tenant_id) values
  ('f2000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111'),
  ('f2000000-0000-4000-8000-000000000002', '22222222-2222-4222-8222-222222222222');
insert into public.assistant_messages (tenant_id, conversation_id, role, content) values
  ('11111111-1111-4111-8111-111111111111', 'f2000000-0000-4000-8000-000000000001', 'customer', 'Imate li termin u četvrtak?'),
  ('22222222-2222-4222-8222-222222222222', 'f2000000-0000-4000-8000-000000000002', 'customer', 'Šišanje sutra?');

do $$
begin
  begin
    insert into public.assistant_messages (tenant_id, conversation_id, role, content)
    values ('11111111-1111-4111-8111-111111111111', 'f2000000-0000-4000-8000-000000000002', 'customer', 'x');
    raise exception 'FAIL: message linked to another tenant''s conversation was accepted';
  exception when foreign_key_violation then null;
  end;

  begin
    update public.assistant_conversations set status = 'waiting' where id = 'f2000000-0000-4000-8000-000000000001';
    raise exception 'FAIL: invalid status was accepted';
  exception when invalid_text_representation then null;
  end;
  begin
    insert into public.assistant_messages (tenant_id, conversation_id, role, content)
    values ('11111111-1111-4111-8111-111111111111', 'f2000000-0000-4000-8000-000000000001', 'system', 'x');
    raise exception 'FAIL: invalid role was accepted';
  exception when invalid_text_representation then null;
  end;

  begin
    insert into public.assistant_messages (tenant_id, conversation_id, role, content)
    values ('11111111-1111-4111-8111-111111111111', 'f2000000-0000-4000-8000-000000000001', 'tool', '');
    raise exception 'FAIL: tool message without tool_name was accepted';
  exception when check_violation then null;
  end;
end $$;

set local role anon;

do $$
declare
  n int;
begin
  select count(*) into n from public.assistant_conversations;
  if n <> 0 then raise exception 'FAIL: anon can see % conversations', n; end if;
  select count(*) into n from public.assistant_messages;
  if n <> 0 then raise exception 'FAIL: anon can see % messages', n; end if;
  begin
    insert into public.assistant_conversations (tenant_id) values ('11111111-1111-4111-8111-111111111111');
    raise exception 'FAIL: anon could create a conversation';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "f1000000-0000-4000-8000-000000000001", "role": "authenticated"}', true);

do $$
declare
  n int;
begin
  select count(*) into n from public.assistant_conversations;
  if n <> 1 then raise exception 'FAIL: M&S owner sees % conversations, expected 1', n; end if;
  select count(*) into n from public.assistant_messages;
  if n <> 1 then raise exception 'FAIL: M&S owner sees % messages, expected 1', n; end if;

  insert into public.assistant_messages (tenant_id, conversation_id, role, content)
  values ('11111111-1111-4111-8111-111111111111', 'f2000000-0000-4000-8000-000000000001', 'owner', 'Da, četvrtak je slobodan.');
  update public.assistant_conversations set status = 'needs_human' where id = 'f2000000-0000-4000-8000-000000000001';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL: owner could not update own conversation'; end if;

  update public.assistant_conversations set status = 'closed' where id = 'f2000000-0000-4000-8000-000000000002';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: M&S owner updated an Oštrica conversation'; end if;
  begin
    insert into public.assistant_messages (tenant_id, conversation_id, role, content)
    values ('22222222-2222-4222-8222-222222222222', 'f2000000-0000-4000-8000-000000000002', 'owner', 'x');
    raise exception 'FAIL: M&S owner wrote into an Oštrica conversation';
  exception when insufficient_privilege then null;
  end;

  raise notice 'All assistant rules passed';
end $$;

rollback;
