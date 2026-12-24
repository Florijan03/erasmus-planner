-- Shared Trips. A Trip has Participants (its creator included). On a Trip,
-- every Participant sees every Cost except other people's Private Costs; a
-- Per-person Cost is carried in full by each Participant. Mirrors the Plan
-- module: Participants edit the Trip and its Shared and Per-person Costs;
-- only the creator of a Trip or Cost deletes it.

create table public.trip_participants (
  trip_id uuid not null references public.trips (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  primary key (trip_id, student_id)
);

create index trip_participants_student_id on public.trip_participants (student_id);

alter table public.trip_participants enable row level security;

-- Every existing Trip is its creator's alone.
insert into public.trip_participants (trip_id, student_id)
select id, created_by from public.trips;

alter table public.costs drop constraint costs_sharing_check;
alter table public.costs
  add constraint costs_sharing_check check (sharing in ('personal', 'shared', 'per_person')),
  add constraint costs_per_person_on_trips check (sharing <> 'per_person' or trip_id is not null),
  add column is_private boolean not null default false,
  add constraint costs_private_is_personal check (not is_private or sharing = 'personal');

-- Security definer so policies can use them without recursion. Each looks up
-- a table other than the one its policy protects (see CLAUDE.md).
create function public.is_trip_participant(trip uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.trip_participants
    where trip_id = trip and student_id = (select auth.uid())
  );
$$;

create function public.owns_trip(trip uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.trips where id = trip and created_by = (select auth.uid())
  );
$$;

revoke all on function public.is_trip_participant(uuid) from public, anon;
grant execute on function public.is_trip_participant(uuid) to authenticated;
revoke all on function public.owns_trip(uuid) from public, anon;
grant execute on function public.owns_trip(uuid) to authenticated;

-- Whoever may edit a Cost: its creator, a Participant of a Shared Cost, or
-- anyone on the Trip of a Shared or Per-person Trip Cost. (Used by Shares.)
create or replace function public.can_edit_cost(cost uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.costs c
    where c.id = cost
      and (
        c.created_by = (select auth.uid())
        or exists (
          select 1 from public.cost_shares s
          where s.cost_id = c.id and s.student_id = (select auth.uid())
        )
        or (
          c.trip_id is not null
          and c.sharing in ('shared', 'per_person')
          and exists (
            select 1 from public.trip_participants tp
            where tp.trip_id = c.trip_id and tp.student_id = (select auth.uid())
          )
        )
      )
  );
$$;

-- Trips
drop policy "owners read their trips" on public.trips;
drop policy "owners edit their trips" on public.trips;

create policy "participants read their trips"
  on public.trips for select
  to authenticated
  using (
    (select public.is_invited())
    and (created_by = (select auth.uid()) or public.is_trip_participant(id))
  );

create policy "participants edit their trips"
  on public.trips for update
  to authenticated
  using (
    (select public.is_invited())
    and (created_by = (select auth.uid()) or public.is_trip_participant(id))
  )
  with check (public.is_stay_member(stay_id));

-- Who is on a Trip: Participants see it; the creator chooses it.
create policy "participants see who is on the trip"
  on public.trip_participants for select
  to authenticated
  using (
    (select public.is_invited())
    and (public.is_trip_participant(trip_id) or public.owns_trip(trip_id))
  );

create policy "creators add participants from their stay"
  on public.trip_participants for insert
  to authenticated
  with check (
    (select public.is_invited())
    and public.owns_trip(trip_id)
    and (student_id = (select auth.uid()) or public.shares_stay_with(student_id))
  );

grant select, insert on public.trip_participants to authenticated;

-- Costs: Trip Participants see all of a Trip's Costs except others' Private ones.
drop policy "owners and participants read costs" on public.costs;
drop policy "owners and participants edit costs" on public.costs;

create policy "owners participants and trip members read costs"
  on public.costs for select
  to authenticated
  using (
    (select public.is_invited())
    and (
      created_by = (select auth.uid())
      or public.is_cost_participant(id)
      or (trip_id is not null and not is_private and public.is_trip_participant(trip_id))
    )
  );

create policy "owners participants and trip members edit costs"
  on public.costs for update
  to authenticated
  using (
    (select public.is_invited())
    and (
      created_by = (select auth.uid())
      or public.is_cost_participant(id)
      or (
        trip_id is not null
        and sharing in ('shared', 'per_person')
        and public.is_trip_participant(trip_id)
      )
    )
  )
  with check (
    public.is_stay_member(stay_id)
    and exists (select 1 from public.categories c where c.id = category_id)
    and (trip_id is null or exists (
      select 1 from public.trips t where t.id = trip_id and t.stay_id = costs.stay_id
    ))
  );

grant update (is_private) on public.costs to authenticated;
