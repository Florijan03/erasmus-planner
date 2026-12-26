-- A Trip's plan: places to visit, where to eat, things to try and anything
-- else, each with an optional note and link and a status. Everyone on the
-- Trip reads and edits it.
create table public.trip_plan_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  created_by uuid not null default auth.uid() references public.students (id),
  kind text not null check (kind in ('visit', 'eat', 'try', 'other')),
  name text not null check (length(trim(name)) > 0),
  note text,
  url text check (url is null or url ~* '^https?://'),
  status text not null default 'want' check (status in ('want', 'booked', 'done')),
  created_at timestamptz not null default now()
);

create index trip_plan_items_trip_id on public.trip_plan_items (trip_id);

alter table public.trip_plan_items enable row level security;

-- is_trip_participant reads trip_participants, not this table (see CLAUDE.md).
create policy "participants read the plan"
  on public.trip_plan_items for select
  to authenticated
  using ((select public.is_invited()) and public.is_trip_participant(trip_id));

create policy "participants add to the plan"
  on public.trip_plan_items for insert
  to authenticated
  with check (
    created_by = (select auth.uid())
    and (select public.is_invited())
    and public.is_trip_participant(trip_id)
  );

create policy "participants edit the plan"
  on public.trip_plan_items for update
  to authenticated
  using ((select public.is_invited()) and public.is_trip_participant(trip_id))
  with check ((select public.is_invited()) and public.is_trip_participant(trip_id));

create policy "participants remove from the plan"
  on public.trip_plan_items for delete
  to authenticated
  using ((select public.is_invited()) and public.is_trip_participant(trip_id));

grant select, insert, delete on public.trip_plan_items to authenticated;
grant update (kind, name, note, url, status) on public.trip_plan_items to authenticated;
