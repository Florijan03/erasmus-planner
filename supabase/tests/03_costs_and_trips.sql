-- Personal, Shared, Per-person and Private Costs, and Trip Participants.
-- Shared start of every test file (copied in, since each file runs alone).
-- Run with `npm run test:db`; results are collected in pg_temp.tap and
-- returned at the end, just before the ROLLBACK.
-- Everything below happens inside one transaction that ends in ROLLBACK, so
-- the tests can run against the live database without leaving anything.
begin;
create extension if not exists pgtap with schema extensions;
create temp table tap (n serial, line text);
insert into tap (line) select plan(23);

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
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000002', $$select count(*)::text from public.costs where id = 'd0000000-0000-4000-8000-000000000001'$$), '0',
  'a Personal Cost is hidden from other Students');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$with i as (insert into public.costs (id, stay_id, name, amount_cents, category_id, recurrence, sharing, split_mode) values ('d0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'Najam', 70000, 'c0000000-0000-4000-8000-000000000001', 'monthly', 'shared', 'percent') returning 1) select count(*)::text from i$$), '1',
  'a Student adds a Shared Cost');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$with i as (insert into public.cost_shares values ('d0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 6000), ('d0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002', 4000) returning 1) select count(*)::text from i$$), '2',
  'and splits it 60/40');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000002', $$with u as (update public.costs set amount_cents = 75000 where id = 'd0000000-0000-4000-8000-000000000002' returning 1) select count(*)::text from u$$), '1',
  'a Participant edits a Shared Cost');
insert into tap (line) select ok(pg_temp.as_student('a0000000-0000-4000-8000-000000000002', $$select public.bin_cost('d0000000-0000-4000-8000-000000000002')::text$$) like 'error:%',
  'only the creator deletes a Shared Cost');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000003', $$select count(*)::text from public.costs where stay_id = 'b0000000-0000-4000-8000-000000000001'$$), '0',
  'someone outside the stay sees no Costs');

-- A Trip of Ana and Marko with a Per-person Cost, Ana's own Cost and Ana's Private Cost.
insert into public.trips (id, stay_id, created_by, name, starts_on, ends_on)
  values ('e0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'Sevilla', '2026-11-13', '2026-11-15');
insert into public.trip_participants values ('e0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001'), ('e0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002');
insert into public.costs (id, stay_id, created_by, trip_id, name, amount_cents, category_id, recurrence, sharing, is_private) values
  ('d0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', 'Hrana', 3000, 'c0000000-0000-4000-8000-000000000001', 'one_off', 'per_person', false),
  ('d0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', 'Muzej', 1500, 'c0000000-0000-4000-8000-000000000001', 'one_off', 'personal', false),
  ('d0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', 'Tajna', 5000, 'c0000000-0000-4000-8000-000000000001', 'one_off', 'personal', true);
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000002', $$select string_agg(name, ',' order by name) from public.costs where trip_id = 'e0000000-0000-4000-8000-000000000001'$$), 'Hrana,Muzej',
  'a Trip Participant sees every Cost on the Trip except others'' Private ones');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000002', $$with u as (update public.costs set amount_cents = 3500 where id = 'd0000000-0000-4000-8000-000000000003' returning 1) select count(*)::text from u$$), '1',
  'a Trip Participant edits a Per-person Cost');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000002', $$with u as (update public.costs set amount_cents = 1 where id = 'd0000000-0000-4000-8000-000000000004' returning 1) select count(*)::text from u$$), '0',
  'but not someone else''s own Cost');
insert into tap (line) select ok(pg_temp.as_student('a0000000-0000-4000-8000-000000000002', $$select public.change_trip_participants('e0000000-0000-4000-8000-000000000001', array['a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000003']::uuid[])::text$$) like 'error:%',
  'only the creator adds people to a Trip');
insert into public.costs (id, stay_id, created_by, trip_id, name, amount_cents, category_id, recurrence, sharing)
  values ('d0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000001', 'Flamenco', 2500, 'c0000000-0000-4000-8000-000000000001', 'one_off', 'personal');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000002', $$select public.change_trip_participants('e0000000-0000-4000-8000-000000000001', array['a0000000-0000-4000-8000-000000000001']::uuid[])::text$$), '0',
  'a Participant leaves a Trip');
insert into tap (line) select is((select deleted_by::text from public.costs where id = 'd0000000-0000-4000-8000-000000000006'), 'a0000000-0000-4000-8000-000000000002',
  'and their own Costs on it go to their Bin');

-- A Cost's name is optional (it is then called after its Category), but
-- never blank.
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$with i as (insert into public.costs (stay_id, name, amount_cents, category_id, recurrence) values ('b0000000-0000-4000-8000-000000000001', null, 2000, 'c0000000-0000-4000-8000-000000000001', 'monthly') returning 1) select count(*)::text from i$$), '1',
  'a Cost can be saved without a name');
insert into tap (line) select matches(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$with i as (insert into public.costs (stay_id, name, amount_cents, category_id, recurrence) values ('b0000000-0000-4000-8000-000000000001', '   ', 2000, 'c0000000-0000-4000-8000-000000000001', 'monthly') returning 1) select count(*)::text from i$$), '^error: ',
  'a Cost name is never blank');

-- A Trip can wait for its dates: both empty, never only one.
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$with i as (insert into public.trips (stay_id, name) values ('b0000000-0000-4000-8000-000000000001', 'Lisabon') returning 1) select count(*)::text from i$$), '1',
  'a Trip can be saved without dates');
insert into tap (line) select matches(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$with i as (insert into public.trips (stay_id, name, starts_on) values ('b0000000-0000-4000-8000-000000000001', 'Lisabon', '2026-10-01') returning 1) select count(*)::text from i$$), '^error: ',
  'but not with only one date');

-- A Cost's link is a web address.
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$with i as (insert into public.costs (stay_id, name, amount_cents, category_id, recurrence, url) values ('b0000000-0000-4000-8000-000000000001', 'Let', 9000, 'c0000000-0000-4000-8000-000000000001', 'monthly', 'https://www.ryanair.com') returning 1) select count(*)::text from i$$), '1',
  'a Cost can carry a link');
insert into tap (line) select matches(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$with i as (insert into public.costs (stay_id, name, amount_cents, category_id, recurrence, url) values ('b0000000-0000-4000-8000-000000000001', 'Let', 9000, 'c0000000-0000-4000-8000-000000000001', 'monthly', 'javascript:alert(1)') returning 1) select count(*)::text from i$$), '^error: ',
  'but only a web address');

-- What a Student paid: only their own ticks, and only of Costs they can see.
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$with i as (insert into public.cost_payments (cost_id, month) values ('d0000000-0000-4000-8000-000000000001', '2026-10') returning 1) select count(*)::text from i$$), '1',
  'a Student ticks a month of their Cost as paid');
insert into tap (line) select matches(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$with i as (insert into public.cost_payments (cost_id, month) values ('d0000000-0000-4000-8000-000000000001', '2026-10') returning 1) select count(*)::text from i$$), '^error: ',
  'but only once');
insert into tap (line) select matches(pg_temp.as_student('a0000000-0000-4000-8000-000000000002', $$with i as (insert into public.cost_payments (cost_id, month) values ('d0000000-0000-4000-8000-000000000001', '2026-10') returning 1) select count(*)::text from i$$), '^error: ',
  'nobody ticks a Cost they cannot see');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000002', $$select count(*)::text from public.cost_payments$$), '0',
  'nor sees what others paid');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$with d as (delete from public.cost_payments where cost_id = 'd0000000-0000-4000-8000-000000000001' returning 1) select count(*)::text from d$$), '1',
  'and a tick can be taken back');

insert into tap (line) select * from finish();
select line from tap order by n;
rollback;
