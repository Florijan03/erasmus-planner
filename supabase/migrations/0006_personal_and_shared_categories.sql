-- Personal and Shared Categories, and the Admin managing Built-in ones.
-- Mirrors the Plan module's rules: Built-in Categories are seen by everyone
-- and managed by the Admin; a Personal Category is seen by its owner only; a
-- Shared Category by its owner and the Students it is shared with. Only the
-- owner renames their Category, and "Ostalo" is never renamed or deleted.

create table public.category_participants (
  category_id uuid not null references public.categories (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  primary key (category_id, student_id)
);

create index category_participants_student_id on public.category_participants (student_id);

alter table public.category_participants enable row level security;

-- Security definer so the policies below can use them without recursion.
create function public.owns_category(category uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.categories
    where id = category and owner_id = (select auth.uid())
  );
$$;

create function public.can_see_category(category uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.categories c
    where c.id = category
      and (
        c.kind = 'built_in'
        or c.owner_id = (select auth.uid())
        or exists (
          select 1 from public.category_participants p
          where p.category_id = c.id and p.student_id = (select auth.uid())
        )
      )
  );
$$;

revoke all on function public.owns_category(uuid) from public, anon;
grant execute on function public.owns_category(uuid) to authenticated;
revoke all on function public.can_see_category(uuid) from public, anon;
grant execute on function public.can_see_category(uuid) to authenticated;

-- Categories
drop policy "students read built-in categories" on public.categories;

create policy "students read the categories they can see"
  on public.categories for select
  to authenticated
  using ((select public.is_invited()) and public.can_see_category(id));

create policy "students create their own categories"
  on public.categories for insert
  to authenticated
  with check (
    (select public.is_invited())
    and kind in ('personal', 'shared')
    and owner_id = (select auth.uid())
    and scope = 'stay'
    and not is_protected
  );

create policy "admin creates built-in categories"
  on public.categories for insert
  to authenticated
  with check ((select public.is_admin()) and kind = 'built_in' and not is_protected);

create policy "owners and admin rename categories"
  on public.categories for update
  to authenticated
  using (
    not is_protected
    and (
      (owner_id = (select auth.uid()) and (select public.is_invited()))
      or (kind = 'built_in' and (select public.is_admin()))
    )
  )
  with check (not is_protected);

-- Deleting Personal and Shared Categories (with the Bin) arrives in ticket 11.
create policy "admin deletes built-in categories except ostalo"
  on public.categories for delete
  to authenticated
  using (kind = 'built_in' and not is_protected and (select public.is_admin()));

-- Only the name can change after a Category is created.
revoke update on public.categories from authenticated;
grant update (name) on public.categories to authenticated;
grant insert, delete on public.categories to authenticated;

-- Who a Shared Category is shared with
create policy "students see who shares their categories"
  on public.category_participants for select
  to authenticated
  using ((select public.is_invited()) and public.can_see_category(category_id));

create policy "owners share their category with fellow stay members"
  on public.category_participants for insert
  to authenticated
  with check (
    (select public.is_invited())
    and public.owns_category(category_id)
    and public.shares_stay_with(student_id)
  );

create policy "owners stop sharing their category"
  on public.category_participants for delete
  to authenticated
  using ((select public.is_invited()) and public.owns_category(category_id));

grant select, insert, delete on public.category_participants to authenticated;
