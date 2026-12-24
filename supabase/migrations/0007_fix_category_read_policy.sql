-- Fix: creating a Category failed. The read policy called can_see_category(),
-- which looks the Category up in the table; while the new row is being
-- returned from its insert, that lookup can't see it yet, so the insert was
-- refused. The policy now checks the row's own columns, and only the
-- participants lookup goes through a function.

create function public.is_category_participant(category uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.category_participants
    where category_id = category and student_id = (select auth.uid())
  );
$$;

revoke all on function public.is_category_participant(uuid) from public, anon;
grant execute on function public.is_category_participant(uuid) to authenticated;

drop policy "students read the categories they can see" on public.categories;

create policy "students read the categories they can see"
  on public.categories for select
  to authenticated
  using (
    (select public.is_invited())
    and (
      kind = 'built_in'
      or owner_id = (select auth.uid())
      or public.is_category_participant(id)
    )
  );
