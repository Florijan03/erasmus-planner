-- Deleting Personal and Shared Categories, through the Bin. Mirrors the Plan
-- module's binCategory: only the creator deletes; the Category and every Cost
-- in it (also other Participants' Costs) go to the Bin together; whoever
-- deleted it, its Participants and the Admin can restore it; a Cost of a
-- binned Category only comes back with it. Deleting a Category for good
-- moves its binned Costs to "Ostalo", so restoring them later always works.

alter table public.categories
  add column deleted_at timestamptz,
  add column deleted_by uuid references public.students (id) on delete set null;

create policy "admin reads binned categories"
  on public.categories for select
  to authenticated
  using (deleted_at is not null and (select public.is_admin()));

-- Costs can't be put in a binned Category.
drop policy "students add costs to their stay" on public.costs;
create policy "students add costs to their stay"
  on public.costs for insert
  to authenticated
  with check (
    created_by = (select auth.uid())
    and (select public.is_invited())
    and public.is_stay_member(stay_id)
    and exists (select 1 from public.categories c where c.id = category_id and c.deleted_at is null)
    and (trip_id is null or exists (
      select 1 from public.trips t where t.id = trip_id and t.stay_id = costs.stay_id
    ))
  );

create function public.bin_category(category uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  binned_at timestamptz := now();
begin
  update public.categories
  set deleted_at = binned_at, deleted_by = (select auth.uid())
  where id = category
    and owner_id = (select auth.uid())
    and kind in ('personal', 'shared')
    and not is_protected
    and deleted_at is null
    and (select public.is_invited());
  if not found then
    raise exception 'not-allowed';
  end if;

  update public.costs
  set deleted_at = binned_at, deleted_by = (select auth.uid()), deleted_with = 'category'
  where category_id = category and deleted_at is null;
end;
$$;

create function public.restore_category(category uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.categories;
  me uuid := (select auth.uid());
begin
  select * into c from public.categories where id = category and deleted_at is not null;
  if not found or not (select public.is_invited()) then
    raise exception 'not-allowed';
  end if;

  if not (
    (select public.is_admin())
    or c.deleted_by = me
    or c.owner_id = me
    or exists (
      select 1 from public.category_participants p where p.category_id = c.id and p.student_id = me
    )
  ) then
    raise exception 'not-allowed';
  end if;

  update public.categories set deleted_at = null, deleted_by = null where id = category;
  update public.costs
  set deleted_at = null, deleted_by = null, deleted_with = null
  where category_id = category and deleted_with = 'category';
end;
$$;

create function public.purge_category(category uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  fallback uuid;
begin
  if not exists (
    select 1 from public.categories
    where id = category and owner_id = (select auth.uid()) and deleted_at is not null
  ) or not (select public.is_invited()) then
    raise exception 'not-allowed';
  end if;

  select id into fallback from public.categories
  where kind = 'built_in' and is_protected and scope = 'stay'
  limit 1;

  -- Its Costs stay in the Bin, now on their own and in "Ostalo".
  update public.costs
  set category_id = fallback,
      deleted_with = case when deleted_with = 'category' then null else deleted_with end
  where category_id = category;

  delete from public.categories where id = category;
end;
$$;

-- A Cost can't come back on its own while its Category is in the Bin.
create or replace function public.restore_cost(cost uuid)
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
  if exists (select 1 from public.categories k where k.id = c.category_id and k.deleted_at is not null) then
    raise exception 'category-in-bin';
  end if;

  update public.costs
  set deleted_at = null, deleted_by = null, deleted_with = null
  where id = cost;
end;
$$;

revoke all on function public.bin_category(uuid) from public, anon;
revoke all on function public.restore_category(uuid) from public, anon;
revoke all on function public.purge_category(uuid) from public, anon;
grant execute on function public.bin_category(uuid) to authenticated;
grant execute on function public.restore_category(uuid) to authenticated;
grant execute on function public.purge_category(uuid) to authenticated;
