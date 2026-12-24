-- The Bin. Deleting a Cost or Trip now only marks it deleted (who and when);
-- a Trip's Costs go to the Bin with it. Restoring and deleting for good are
-- functions that enforce the Plan module's rules:
--   - only the creator sends something to the Bin or deletes it for good;
--   - whoever deleted it, everyone who takes part in it, and the Admin can
--     see it in the Bin and restore it;
--   - a Cost of a Trip that is still in the Bin can't be restored on its own.
-- The app hides binned rows from the plan; the deleted_* columns can't be
-- written directly (they are not in the update grants).

alter table public.costs
  add column deleted_at timestamptz,
  add column deleted_by uuid references public.students (id) on delete set null,
  add column deleted_with text check (deleted_with in ('trip', 'category'));

alter table public.trips
  add column deleted_at timestamptz,
  add column deleted_by uuid references public.students (id) on delete set null;

-- The Admin sees everyone's Bin.
create policy "admin reads binned costs"
  on public.costs for select
  to authenticated
  using (deleted_at is not null and (select public.is_admin()));

create policy "admin reads binned trips"
  on public.trips for select
  to authenticated
  using (deleted_at is not null and (select public.is_admin()));

create function public.bin_cost(cost uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.costs
  set deleted_at = now(), deleted_by = (select auth.uid()), deleted_with = null
  where id = cost
    and created_by = (select auth.uid())
    and deleted_at is null
    and (select public.is_invited());
  if not found then
    raise exception 'not-allowed';
  end if;
end;
$$;

create function public.bin_trip(trip uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  binned_at timestamptz := now();
begin
  update public.trips
  set deleted_at = binned_at, deleted_by = (select auth.uid())
  where id = trip
    and created_by = (select auth.uid())
    and deleted_at is null
    and (select public.is_invited());
  if not found then
    raise exception 'not-allowed';
  end if;

  update public.costs
  set deleted_at = binned_at, deleted_by = (select auth.uid()), deleted_with = 'trip'
  where trip_id = trip and deleted_at is null;
end;
$$;

create function public.restore_cost(cost uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.costs;
  me uuid := (select auth.uid());
begin
  select * into c from public.costs where id = cost and deleted_at is not null;
  if not found or not (select public.is_invited()) then
    raise exception 'not-allowed';
  end if;

  if not (
    (select public.is_admin())
    or c.deleted_by = me
    or c.created_by = me
    or exists (select 1 from public.cost_shares s where s.cost_id = c.id and s.student_id = me)
    or (
      c.trip_id is not null and not c.is_private
      and exists (
        select 1 from public.trip_participants tp where tp.trip_id = c.trip_id and tp.student_id = me
      )
    )
  ) then
    raise exception 'not-allowed';
  end if;

  if exists (select 1 from public.trips t where t.id = c.trip_id and t.deleted_at is not null) then
    raise exception 'trip-in-bin';
  end if;

  update public.costs
  set deleted_at = null, deleted_by = null, deleted_with = null
  where id = cost;
end;
$$;

create function public.restore_trip(trip uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  t public.trips;
  me uuid := (select auth.uid());
begin
  select * into t from public.trips where id = trip and deleted_at is not null;
  if not found or not (select public.is_invited()) then
    raise exception 'not-allowed';
  end if;

  if not (
    (select public.is_admin())
    or t.deleted_by = me
    or t.created_by = me
    or exists (select 1 from public.trip_participants tp where tp.trip_id = t.id and tp.student_id = me)
  ) then
    raise exception 'not-allowed';
  end if;

  update public.trips set deleted_at = null, deleted_by = null where id = trip;
  update public.costs
  set deleted_at = null, deleted_by = null, deleted_with = null
  where trip_id = trip and deleted_with = 'trip';
end;
$$;

-- Deleting for good: only the creator, and only from the Bin.
create function public.purge_cost(cost uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.costs
  where id = cost and created_by = (select auth.uid()) and deleted_at is not null
    and (select public.is_invited());
  if not found then
    raise exception 'not-allowed';
  end if;
end;
$$;

create function public.purge_trip(trip uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.trips
  where id = trip and created_by = (select auth.uid()) and deleted_at is not null
    and (select public.is_invited());
  if not found then
    raise exception 'not-allowed';
  end if;
end;
$$;

revoke all on function public.bin_cost(uuid) from public, anon;
revoke all on function public.bin_trip(uuid) from public, anon;
revoke all on function public.restore_cost(uuid) from public, anon;
revoke all on function public.restore_trip(uuid) from public, anon;
revoke all on function public.purge_cost(uuid) from public, anon;
revoke all on function public.purge_trip(uuid) from public, anon;
grant execute on function public.bin_cost(uuid) to authenticated;
grant execute on function public.bin_trip(uuid) to authenticated;
grant execute on function public.restore_cost(uuid) to authenticated;
grant execute on function public.restore_trip(uuid) to authenticated;
grant execute on function public.purge_cost(uuid) to authenticated;
grant execute on function public.purge_trip(uuid) to authenticated;

-- Deleting now goes through the Bin; direct deletes are no longer needed.
drop policy "only the creator deletes a cost" on public.costs;
drop policy "owners delete their trips" on public.trips;
revoke delete on public.costs from authenticated;
revoke delete on public.trips from authenticated;
