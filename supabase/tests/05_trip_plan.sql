-- A Trip's plan: who reads and edits it.
-- Shared start of every test file (copied in, since each file runs alone).
-- Run with `npm run test:db`; results are collected in pg_temp.tap and
-- returned at the end, just before the ROLLBACK.
-- Everything below happens inside one transaction that ends in ROLLBACK, so
-- the tests can run against the live database without leaving anything.
begin;
create extension if not exists pgtap with schema extensions;
create temp table tap (n serial, line text);
insert into tap (line) select plan(19);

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

-- Ana's Trip, with Marko on it; Vanja is not.
insert into public.trips (id, stay_id, created_by, name, starts_on, ends_on)
  values ('e0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'Lisabon', '2026-10-09', '2026-10-11');
insert into public.trip_participants values
  ('e0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001'),
  ('e0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002');

insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$with i as (insert into public.trip_plan_items (id, trip_id, kind, name, url) values ('f0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', 'visit', 'Torre de Belém', 'https://visitlisboa.com') returning 1) select count(*)::text from i$$), '1',
  'someone on the Trip adds to its plan');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000002', $$select name from public.trip_plan_items where id = 'f0000000-0000-4000-8000-000000000001'$$), 'Torre de Belém',
  'everyone on the Trip reads its plan');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000002', $$with u as (update public.trip_plan_items set status = 'done' where id = 'f0000000-0000-4000-8000-000000000001' returning 1) select count(*)::text from u$$), '1',
  'and ticks it off');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000003', $$select count(*)::text from public.trip_plan_items$$), '0',
  'someone not on the Trip does not see its plan');
insert into tap (line) select matches(pg_temp.as_student('a0000000-0000-4000-8000-000000000003', $$with i as (insert into public.trip_plan_items (trip_id, kind, name) values ('e0000000-0000-4000-8000-000000000001', 'eat', 'Uljez') returning 1) select count(*)::text from i$$), '^error: ',
  'nor adds to it');
insert into tap (line) select matches(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$with i as (insert into public.trip_plan_items (trip_id, kind, name, url) values ('e0000000-0000-4000-8000-000000000001', 'eat', 'Loš link', 'javascript:alert(1)') returning 1) select count(*)::text from i$$), '^error: ',
  'a link must be a web address');

-- Turned into a Cost: the item remembers it, until the Cost is deleted for good.
insert into public.costs (id, stay_id, created_by, trip_id, name, amount_cents, category_id, recurrence)
  values ('d0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', 'Ulaznica', 1500, 'c0000000-0000-4000-8000-000000000001', 'one_off');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$with u as (update public.trip_plan_items set cost_id = 'd0000000-0000-4000-8000-000000000009' where id = 'f0000000-0000-4000-8000-000000000001' returning 1) select count(*)::text from u$$), '1',
  'a plan item remembers the Cost it became');
delete from public.costs where id = 'd0000000-0000-4000-8000-000000000009';
insert into tap (line) select is((select cost_id::text from public.trip_plan_items where id = 'f0000000-0000-4000-8000-000000000001'), null,
  'and forgets it when the Cost is deleted for good');

-- Where the Trip goes: anyone on it sets the place, and only as a whole.
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000002', $$with u as (update public.trips set place_name = 'Lisabon', place_country = 'Portugal', place_lat = 38.72, place_lng = -9.14 where id = 'e0000000-0000-4000-8000-000000000001' returning 1) select count(*)::text from u$$), '1',
  'someone on the Trip sets where it goes');
insert into tap (line) select matches(pg_temp.as_student('a0000000-0000-4000-8000-000000000002', $$with u as (update public.trips set place_lat = null where id = 'e0000000-0000-4000-8000-000000000001' returning 1) select count(*)::text from u$$), '^error: ',
  'a place is never half saved');

-- Where an item is: anyone on the Trip puts it on the map, only as a whole point.
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000002', $$with u as (update public.trip_plan_items set place_lat = 38.6916, place_lng = -9.2160 where id = 'f0000000-0000-4000-8000-000000000001' returning 1) select count(*)::text from u$$), '1',
  'someone on the Trip puts an item on the map');
insert into tap (line) select matches(pg_temp.as_student('a0000000-0000-4000-8000-000000000002', $$with u as (update public.trip_plan_items set place_lng = null where id = 'f0000000-0000-4000-8000-000000000001' returning 1) select count(*)::text from u$$), '^error: ',
  'an item''s place is never half saved');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000003', $$with u as (update public.trip_plan_items set place_lat = 0, place_lng = 0 returning 1) select count(*)::text from u$$), '0',
  'someone not on the Trip moves no place');

insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000002', $$with u as (update public.trip_plan_items set status = 'to_book' where id = 'f0000000-0000-4000-8000-000000000001' returning 1) select count(*)::text from u$$), '1',
  'an item can be marked as still to book');
-- By day: an item is put in a day; the days are the Trip's, and fewer of them
-- leave the items of the days that are gone without a day.
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000002', $$with u as (update public.trip_plan_items set day = 3 where id = 'f0000000-0000-4000-8000-000000000001' returning 1) select count(*)::text from u$$), '1',
  'someone on the Trip puts an item in a day');
insert into tap (line) select matches(pg_temp.as_student('a0000000-0000-4000-8000-000000000002', $$with u as (update public.trip_plan_items set day = 0 where id = 'f0000000-0000-4000-8000-000000000001' returning 1) select count(*)::text from u$$), '^error: ',
  'the first day is day 1');
insert into tap (line) select is(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$with u as (update public.trips set ends_on = '2026-10-10' where id = 'e0000000-0000-4000-8000-000000000001' returning 1) select count(*)::text from u$$), '1',
  'the Trip is made two days long');
insert into tap (line) select is((select day::text from public.trip_plan_items where id = 'f0000000-0000-4000-8000-000000000001'), null,
  'a shorter Trip leaves the items of its lost days without a day');
insert into tap (line) select matches(pg_temp.as_student('a0000000-0000-4000-8000-000000000001', $$with u as (update public.trips set day_count = 0 where id = 'e0000000-0000-4000-8000-000000000001' returning 1) select count(*)::text from u$$), '^error: ',
  'a Trip is planned for at least one day');
insert into tap (line) select * from finish();
select line from tap order by n;
rollback;
