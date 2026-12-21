-- Erasmus Stays and the Students who belong to them.
-- The model allows several Erasmus Stays; Students read only the ones they
-- belong to, and only the Admin writes them.

create table public.erasmus_stays (
  id uuid primary key default gen_random_uuid(),
  city text not null check (length(trim(city)) > 0),
  arrives_on date not null,
  departs_on date not null,
  created_at timestamptz not null default now(),
  check (departs_on >= arrives_on)
);

create table public.stay_students (
  stay_id uuid not null references public.erasmus_stays (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (stay_id, student_id)
);

create index stay_students_student_id on public.stay_students (student_id);

alter table public.erasmus_stays enable row level security;
alter table public.stay_students enable row level security;

-- True while the signed-in user's email is still on the invited list.
-- Removing an invitation therefore takes away access right away.
create function public.is_invited()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.students s
    join public.invited_emails i on i.email = s.email
    where s.id = (select auth.uid())
  );
$$;

-- True when the signed-in Student belongs to the given Erasmus Stay.
-- Security definer so policies on stay_students can use it without recursion.
create function public.is_stay_member(stay uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.stay_students
    where stay_id = stay and student_id = (select auth.uid())
  );
$$;

-- True when the signed-in Student and the given Student share an Erasmus Stay.
create function public.shares_stay_with(other uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.stay_students mine
    join public.stay_students theirs on theirs.stay_id = mine.stay_id
    where mine.student_id = (select auth.uid()) and theirs.student_id = other
  );
$$;

revoke all on function public.is_invited() from public, anon;
grant execute on function public.is_invited() to authenticated;
revoke all on function public.is_stay_member(uuid) from public, anon;
grant execute on function public.is_stay_member(uuid) to authenticated;
revoke all on function public.shares_stay_with(uuid) from public, anon;
grant execute on function public.shares_stay_with(uuid) to authenticated;

-- Students: you see yourself (while invited), the Admin sees everyone, and
-- Students in the same Erasmus Stay see each other.
drop policy "students read own record" on public.students;

create policy "students read own record while invited"
  on public.students for select
  to authenticated
  using (id = (select auth.uid()) and (select public.is_invited()));

create policy "admin reads all students"
  on public.students for select
  to authenticated
  using ((select public.is_admin()));

create policy "students read fellow stay members"
  on public.students for select
  to authenticated
  using ((select public.is_invited()) and public.shares_stay_with(id));

-- Erasmus Stays
create policy "members read their stays"
  on public.erasmus_stays for select
  to authenticated
  using ((select public.is_invited()) and public.is_stay_member(id));

create policy "admin manages stays"
  on public.erasmus_stays for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- Who belongs to which Erasmus Stay
create policy "members read their stay's students"
  on public.stay_students for select
  to authenticated
  using ((select public.is_invited()) and public.is_stay_member(stay_id));

create policy "admin manages stay students"
  on public.stay_students for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

grant select, insert, update, delete on public.erasmus_stays to authenticated;
grant select, insert, update, delete on public.stay_students to authenticated;
