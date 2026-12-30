-- What the roles may touch at all, whatever a project's defaults (see 0029):
-- the columns that decide who someone is, or whose a row is, stay out of reach.
-- Shared start of every test file (copied in, since each file runs alone).
-- Run with `npm run test:db`; results are collected in pg_temp.tap and
-- returned at the end, just before the ROLLBACK.
-- Everything below happens inside one transaction that ends in ROLLBACK, so
-- the tests can run against the live database without leaving anything.
begin;
create extension if not exists pgtap with schema extensions;
create temp table tap (n serial, line text);
insert into tap (line) select plan(14);

insert into tap (line) select ok(not has_column_privilege('authenticated', 'public.students', 'is_admin', 'UPDATE'),
  'a Student cannot change who is Admin');
insert into tap (line) select ok(not has_column_privilege('authenticated', 'public.students', 'email', 'UPDATE'),
  'a Student cannot change their email');
insert into tap (line) select ok(not has_column_privilege('authenticated', 'public.students', 'id', 'UPDATE'),
  'a Student cannot change their id');
insert into tap (line) select ok(has_column_privilege('authenticated', 'public.students', 'display_name', 'UPDATE'),
  'a Student can change their name');
insert into tap (line) select ok(not has_table_privilege('authenticated', 'public.students', 'INSERT, DELETE, TRUNCATE'),
  'Students are added and removed only through invitations');
insert into tap (line) select ok(not has_column_privilege('authenticated', 'public.costs', 'created_by', 'UPDATE'),
  'nobody changes who added a Cost');
insert into tap (line) select ok(not has_column_privilege('authenticated', 'public.costs', 'stay_id', 'UPDATE'),
  'a Cost cannot be moved to another stay');
insert into tap (line) select ok(not has_table_privilege('authenticated', 'public.costs', 'DELETE'),
  'Costs go to the Bin, never straight away');
insert into tap (line) select ok(not has_column_privilege('authenticated', 'public.trips', 'created_by', 'UPDATE'),
  'nobody changes who made a Trip');
insert into tap (line) select ok(not has_table_privilege('authenticated', 'public.trips', 'DELETE'),
  'Trips go to the Bin, never straight away');
insert into tap (line) select ok(not has_column_privilege('authenticated', 'public.trip_plan_items', 'trip_id', 'UPDATE'),
  'a plan item cannot be moved to another Trip');
insert into tap (line) select ok(not has_table_privilege('authenticated', 'public.trip_participants', 'UPDATE, DELETE'),
  'who goes changes only through change_trip_participants');
insert into tap (line) select is(
  (select count(*)::int from information_schema.role_table_grants where table_schema = 'public' and grantee = 'anon'), 0,
  'without signing in no table is reachable');
insert into tap (line) select is(
  (select count(*)::int from information_schema.role_table_grants
    where table_schema = 'public' and grantee = 'authenticated' and privilege_type = 'TRUNCATE'), 0,
  'no table can be emptied at once');
insert into tap (line) select * from finish();
select line from tap order by n;
rollback;
