-- The Bin: deleting, restoring and deleting for good.
-- Shared start of every test file (copied in, since each file runs alone).
-- Run with `npm run test:db`; results are collected in pg_temp.tap and
-- returned at the end, just before the ROLLBACK.
-- Everything below happens inside one transaction that ends in ROLLBACK, so
-- the tests can run against the live database without leaving anything.
begin;
create extension if not exists pgtap with schema extensions;
create temp table tap (n serial, line text);
insert into tap (line) select plan(10);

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

insert into public.costs (id, stay_id, created_by, name, amount_cents, category_id, recurrence)
  values ('d0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'Teretana', 3000, 'c0000000-0000-4000-8000-000000000001', 'monthly');
insert into public.trips (id, stay_id, created_by, name, starts_on, ends_on)
  values ('e0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'Sevilla', '2026-11-13', '2026-11-15');
insert into public.trip_participants values ('e0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001'), ('e0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002');
insert into public.costs (id, stay_id, created_by, trip_id, name, amount_cents, category_id, recurrence, sharing)
  values ('d0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', 'Hrana', 3000, 'c0000000-0000-4000-8000-000000000001', 'one_off', 'per_person');

insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$select public.bin_cost('d0000000-0000-4000-8000-000000000001')::text$$), '',
  'the creator sends a Cost to the Bin');
insert into tap (line) select ok(pg_temp.as_student('a0000000-0000-4000-8000-000000000002', $$select public.restore_cost('d0000000-0000-4000-8000-000000000001')::text$$) like 'error:%',
  'someone who cannot see a Personal Cost cannot restore it');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$select public.restore_cost('d0000000-0000-4000-8000-000000000001')::text$$), '',
  'the creator restores it');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$select public.bin_trip('e0000000-0000-4000-8000-000000000001')::text$$), '',
  'the creator sends a Trip to the Bin');
insert into tap (line) select is((select deleted_with from public.costs where id = 'd0000000-0000-4000-8000-000000000002'), 'trip',
  'its Costs go with it');
insert into tap (line) select ok(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$select public.restore_cost('d0000000-0000-4000-8000-000000000002')::text$$) like '%trip-in-bin%',
  'a Cost of a binned Trip does not come back alone');
insert into tap (line) select ok(pg_temp.as_student('a0000000-0000-4000-8000-000000000002', $$select public.purge_trip('e0000000-0000-4000-8000-000000000001')::text$$) like 'error:%',
  'only the creator deletes a Trip for good');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000002', $$select public.restore_trip('e0000000-0000-4000-8000-000000000001')::text$$), '',
  'a Participant restores the Trip');
insert into tap (line) select is((select (deleted_at is null)::text from public.costs where id = 'd0000000-0000-4000-8000-000000000002'), 'true',
  'and its Costs come back with it');
insert into tap (line) select ok(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$select public.purge_cost('d0000000-0000-4000-8000-000000000001')::text$$) like 'error:%',
  'nothing is deleted for good unless it is in the Bin');

insert into tap (line) select * from finish();
select line from tap order by n;
rollback;
