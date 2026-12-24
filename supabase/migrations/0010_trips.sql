-- Personal Trips: a Trip with its own dates and its own One-off Costs, which
-- count in the month the Trip starts (worked out by the Plan module). For now
-- a Trip belongs to its creator only; shared Trips arrive in ticket 08.

create table public.trips (
  id uuid primary key default gen_random_uuid(),
  stay_id uuid not null references public.erasmus_stays (id) on delete cascade,
  created_by uuid not null default auth.uid() references public.students (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  starts_on date not null,
  ends_on date not null,
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on)
);

create index trips_stay_id on public.trips (stay_id);

alter table public.trips enable row level security;

-- Deleting a Trip deletes its Costs (the Bin arrives in ticket 09).
alter table public.costs
  add column trip_id uuid references public.trips (id) on delete cascade;

create index costs_trip_id on public.costs (trip_id);

-- A Trip's Cost is one-off and takes its month from the Trip, so it stores
-- none. Other One-off Costs still need a month.
alter table public.costs drop constraint costs_check;
alter table public.costs
  add constraint costs_trip_cost_is_one_off
    check (trip_id is null or (recurrence = 'one_off' and month is null)),
  add constraint costs_one_off_has_month
    check (trip_id is not null or ((recurrence = 'one_off') = (month is not null)));

create policy "owners read their trips"
  on public.trips for select
  to authenticated
  using (created_by = (select auth.uid()) and (select public.is_invited()));

create policy "students plan trips in their stay"
  on public.trips for insert
  to authenticated
  with check (
    created_by = (select auth.uid())
    and (select public.is_invited())
    and public.is_stay_member(stay_id)
  );

create policy "owners edit their trips"
  on public.trips for update
  to authenticated
  using (created_by = (select auth.uid()) and (select public.is_invited()))
  with check (public.is_stay_member(stay_id));

create policy "owners delete their trips"
  on public.trips for delete
  to authenticated
  using (created_by = (select auth.uid()) and (select public.is_invited()));

revoke update on public.trips from authenticated;
grant update (name, starts_on, ends_on) on public.trips to authenticated;
grant select, insert, delete on public.trips to authenticated;

-- A Cost can only be put on a Trip of the same stay that the Student can see.
drop policy "students add personal costs to their stay" on public.costs;
drop policy "owners and participants edit costs" on public.costs;

create policy "students add costs to their stay"
  on public.costs for insert
  to authenticated
  with check (
    created_by = (select auth.uid())
    and (select public.is_invited())
    and public.is_stay_member(stay_id)
    and exists (select 1 from public.categories c where c.id = category_id)
    and (trip_id is null or exists (
      select 1 from public.trips t where t.id = trip_id and t.stay_id = costs.stay_id
    ))
  );

create policy "owners and participants edit costs"
  on public.costs for update
  to authenticated
  using (
    (select public.is_invited())
    and (created_by = (select auth.uid()) or public.is_cost_participant(id))
  )
  with check (
    public.is_stay_member(stay_id)
    and exists (select 1 from public.categories c where c.id = category_id)
    and (trip_id is null or exists (
      select 1 from public.trips t where t.id = trip_id and t.stay_id = costs.stay_id
    ))
  );
