-- Shared Costs: a Cost split between Participants, each carrying a Share.
-- Mirrors the Plan module: Participants see and edit a Shared Cost, only its
-- creator deletes it. (That its Category is visible to every Participant is
-- checked by the app with the Plan module before saving.)

alter table public.costs drop constraint costs_sharing_check;
alter table public.costs
  add constraint costs_sharing_check check (sharing in ('personal', 'shared')),
  add column split_mode text check (split_mode in ('equal', 'percent', 'amount')),
  add constraint costs_split_mode_for_shared check ((sharing = 'shared') = (split_mode is not null));

-- One row per Participant. value: null for an equal split, hundredths of a
-- percent for a percentage split (6000 = 60 %), cents for an amount split.
create table public.cost_shares (
  cost_id uuid not null references public.costs (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  value integer check (value >= 0),
  primary key (cost_id, student_id)
);

create index cost_shares_student_id on public.cost_shares (student_id);

alter table public.cost_shares enable row level security;

-- Security definer so policies can use them without recursion. Each looks up
-- a table other than the one its policy protects (see CLAUDE.md).
create function public.is_cost_participant(cost uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.cost_shares
    where cost_id = cost and student_id = (select auth.uid())
  );
$$;

create function public.can_edit_cost(cost uuid)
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
      )
  );
$$;

revoke all on function public.is_cost_participant(uuid) from public, anon;
grant execute on function public.is_cost_participant(uuid) to authenticated;
revoke all on function public.can_edit_cost(uuid) from public, anon;
grant execute on function public.can_edit_cost(uuid) to authenticated;

-- Costs: the owner, or a Participant of a Shared Cost, reads and edits it.
drop policy "owners read their personal costs" on public.costs;
drop policy "owners edit their personal costs" on public.costs;
drop policy "owners delete their personal costs" on public.costs;

create policy "owners and participants read costs"
  on public.costs for select
  to authenticated
  using (
    (select public.is_invited())
    and (created_by = (select auth.uid()) or public.is_cost_participant(id))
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
  );

create policy "only the creator deletes a cost"
  on public.costs for delete
  to authenticated
  using (created_by = (select auth.uid()) and (select public.is_invited()));

-- The creator of a Cost never changes.
revoke update on public.costs from authenticated;
grant update (
  name, amount_cents, category_id, note, recurrence, start_month, end_month, month,
  sharing, split_mode, updated_at
) on public.costs to authenticated;

-- Shares: whoever can edit the Cost sets them, for Students of the same stay.
create policy "participants read shares"
  on public.cost_shares for select
  to authenticated
  using ((select public.is_invited()) and public.can_edit_cost(cost_id));

create policy "editors add shares"
  on public.cost_shares for insert
  to authenticated
  with check (
    (select public.is_invited())
    and public.can_edit_cost(cost_id)
    and (student_id = (select auth.uid()) or public.shares_stay_with(student_id))
  );

create policy "editors change shares"
  on public.cost_shares for update
  to authenticated
  using ((select public.is_invited()) and public.can_edit_cost(cost_id))
  with check (student_id = (select auth.uid()) or public.shares_stay_with(student_id));

create policy "editors remove shares"
  on public.cost_shares for delete
  to authenticated
  using ((select public.is_invited()) and public.can_edit_cost(cost_id));

grant select, insert, update, delete on public.cost_shares to authenticated;
