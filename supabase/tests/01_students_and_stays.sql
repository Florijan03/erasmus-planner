-- Who sees which Students, stays and invitations, and who may change names.
-- Shared start of every test file (copied in, since each file runs alone).
-- Run with `npm run test:db`; results are collected in pg_temp.tap and
-- returned at the end, just before the ROLLBACK.
-- Everything below happens inside one transaction that ends in ROLLBACK, so
-- the tests can run against the live database without leaving anything.
begin;
create extension if not exists pgtap with schema extensions;
create temp table tap (n serial, line text);
insert into tap (line) select plan(15);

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

insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$select count(*)::text from public.students where id = 'a0000000-0000-4000-8000-000000000001'$$), '1',
  'a Student sees their own record');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$select count(*)::text from public.students where id = 'a0000000-0000-4000-8000-000000000002'$$), '1',
  'a Student sees fellow Students of their stay');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$select count(*)::text from public.students where id = 'a0000000-0000-4000-8000-000000000003'$$), '0',
  'a Student does not see Students outside their stay');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$select count(*)::text from public.erasmus_stays where id = 'b0000000-0000-4000-8000-000000000001'$$), '1',
  'a Student sees their stay');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000003', $$select count(*)::text from public.erasmus_stays where id = 'b0000000-0000-4000-8000-000000000001'$$), '0',
  'a Student does not see a stay they are not in');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$select count(*)::text from public.invited_emails$$), '0',
  'a Student cannot read the invitations');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000004', $$select count(*)::text from public.invited_emails where email like '%@test.invalid'$$), '4',
  'the Admin reads the invitations');
insert into tap (line) select ok(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$insert into public.erasmus_stays (city, arrives_on, departs_on) values ('X', '2026-09-01', '2026-10-01') returning 1$$) like 'error:%',
  'a Student cannot create a stay');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$with u as (update public.students set display_name = 'Ana B.' where id = 'a0000000-0000-4000-8000-000000000001' returning 1) select count(*)::text from u$$), '1',
  'a Student changes their own name');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$with u as (update public.students set display_name = 'Hack' where id = 'a0000000-0000-4000-8000-000000000002' returning 1) select count(*)::text from u$$), '0',
  'a Student cannot rename someone else');
insert into tap (line) select ok(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$update public.students set is_admin = true where id = 'a0000000-0000-4000-8000-000000000001' returning 1$$) like 'error:%',
  'a Student cannot make themselves Admin');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$with u as (update public.students set language = 'en' where id = 'a0000000-0000-4000-8000-000000000001' returning language) select language from u$$), 'en',
  'a Student switches their own language');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$with u as (update public.students set language = 'en' where id = 'a0000000-0000-4000-8000-000000000002' returning 1) select count(*)::text from u$$), '0',
  'a Student cannot change someone else''s language');
insert into tap (line) select ok(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$update public.students set language = 'de' where id = 'a0000000-0000-4000-8000-000000000001' returning 1$$) like 'error:%',
  'only Croatian and English are allowed');
delete from public.invited_emails where email = 'ana@test.invalid';
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$select count(*)::text from public.students where id = 'a0000000-0000-4000-8000-000000000001'$$), '0',
  'a removed invitation takes away access at once');

insert into tap (line) select * from finish();
select line from tap order by n;
rollback;
