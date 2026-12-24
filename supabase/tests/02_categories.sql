-- Personal and Shared Categories: who sees, renames and deletes them.
-- Shared start of every test file (copied in, since each file runs alone).
-- Run with `npm run test:db`; results are collected in pg_temp.tap and
-- returned at the end, just before the ROLLBACK.
-- Everything below happens inside one transaction that ends in ROLLBACK, so
-- the tests can run against the live database without leaving anything.
begin;
create extension if not exists pgtap with schema extensions;
create temp table tap (n serial, line text);
insert into tap (line) select plan(9);

-- Made-up Students: Ana and Marko share a stay; Vanja is invited but not in
-- it; Admin is the Admin.
insert into auth.users (id, email) values
  ('a0000000-0000-4000-8000-000000000001', 'ana@test.invalid'),
  ('a0000000-0000-4000-8000-000000000002', 'marko@test.invalid'),
  ('a0000000-0000-4000-8000-000000000003', 'vanja@test.invalid'),
  ('a0000000-0000-4000-8000-000000000004', 'admin@test.invalid');
insert into public.invited_emails (email, is_admin) values
  ('ana@test.invalid', false), ('marko@test.invalid', false),
  ('vanja@test.invalid', false), ('admin@test.invalid', true);
insert into public.students (id, email, is_admin) values
  ('a0000000-0000-4000-8000-000000000001', 'ana@test.invalid', false),
  ('a0000000-0000-4000-8000-000000000002', 'marko@test.invalid', false),
  ('a0000000-0000-4000-8000-000000000003', 'vanja@test.invalid', false),
  ('a0000000-0000-4000-8000-000000000004', 'admin@test.invalid', true);
insert into public.erasmus_stays (id, city, arrives_on, departs_on)
  values ('b0000000-0000-4000-8000-000000000001', 'Testgrad', '2026-09-01', '2027-01-31');
insert into public.stay_students (stay_id, student_id) values
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001'),
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002');
insert into public.categories (id, name, kind, scope)
  values ('c0000000-0000-4000-8000-000000000001', 'Testna kategorija', 'built_in', 'stay');

-- Runs one query as a signed-in Student, with their Row Level Security, and
-- returns its single value as text, or 'error: …' when it fails.
create function pg_temp.as_student(student uuid, query text) returns text
language plpgsql as $f$
declare
  result text;
  own_role text := current_user;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', student, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  begin
    execute query into result;
  exception when others then
    result := 'error: ' || sqlerrm;
  end;
  perform set_config('role', own_role, true);
  return result;
end;
$f$;

insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$with i as (insert into public.categories (id, name, kind, owner_id) values ('c0000000-0000-4000-8000-0000000000a1', 'Teretana', 'personal', 'a0000000-0000-4000-8000-000000000001') returning 1) select count(*)::text from i$$), '1',
  'a Student creates a Personal Category (and gets it back from the insert)');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$with i as (insert into public.categories (id, name, kind, owner_id) values ('c0000000-0000-4000-8000-0000000000a2', 'Stan', 'shared', 'a0000000-0000-4000-8000-000000000001') returning 1) select count(*)::text from i$$), '1',
  'a Student creates a Shared Category');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$with i as (insert into public.category_participants values ('c0000000-0000-4000-8000-0000000000a2', 'a0000000-0000-4000-8000-000000000002') returning 1) select count(*)::text from i$$), '1',
  'the creator shares it with a Student of the stay');
insert into tap (line) select ok(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$insert into public.category_participants values ('c0000000-0000-4000-8000-0000000000a2', 'a0000000-0000-4000-8000-000000000003') returning 1$$) like 'error:%',
  'a Category cannot be shared with someone outside the stay');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000002', $$select string_agg(name, ',' order by name) from public.categories where owner_id = 'a0000000-0000-4000-8000-000000000001'$$), 'Stan',
  'the other Student sees the Shared Category but not the Personal one');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000002', $$with u as (update public.categories set name = 'X' where id = 'c0000000-0000-4000-8000-0000000000a2' returning 1) select count(*)::text from u$$), '0',
  'only the creator renames a Category');
insert into tap (line) select ok(pg_temp.as_student('a0000000-0000-4000-8000-000000000002', $$select public.bin_category('c0000000-0000-4000-8000-0000000000a2')::text$$) like 'error:%',
  'only the creator deletes a Category');
insert into tap (line) select ok(pg_temp.as_student('a0000000-0000-4000-8000-000000000004', $$select public.bin_category((select id from public.categories where is_protected and scope = 'stay' limit 1))::text$$) like 'error:%',
  'nobody deletes Ostalo, not even the Admin');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000004', $$with d as (delete from public.categories where is_protected and scope = 'stay' returning 1) select count(*)::text from d$$), '0',
  'Ostalo cannot be deleted directly either');

insert into tap (line) select * from finish();
select line from tap order by n;
rollback;
