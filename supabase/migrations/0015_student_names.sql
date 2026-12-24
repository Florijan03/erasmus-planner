-- A name each Student chooses for themselves, shown to others instead of the
-- part of their email before the @. A Student can change only their own.

alter table public.students
  add column display_name text
    check (display_name is null or length(trim(display_name)) between 1 and 40);

create policy "students change their own name"
  on public.students for update
  to authenticated
  using (id = (select auth.uid()) and (select public.is_invited()))
  with check (id = (select auth.uid()));

grant update (display_name) on public.students to authenticated;
