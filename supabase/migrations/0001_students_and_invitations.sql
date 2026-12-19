-- Students and the invited-emails list.
-- Only people whose email the Admin has invited become Students; everyone else
-- can complete Google sign-in but is refused by the app (see claim_invitation).

create table public.invited_emails (
  email text primary key check (email = lower(email)),
  is_admin boolean not null default false,
  invited_at timestamptz not null default now()
);

create table public.students (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.invited_emails enable row level security;
alter table public.students enable row level security;

-- True when the signed-in user is a Student marked as Admin.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select s.is_admin from public.students s where s.id = (select auth.uid())),
    false
  );
$$;

-- Called right after Google sign-in. Turns an invited email into a Student
-- (once) and reports whether the signed-in user may use the app.
create function public.claim_invitation()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  user_email text := lower((select auth.jwt() ->> 'email'));
  invitation public.invited_emails;
begin
  if (select auth.uid()) is null or user_email is null then
    return false;
  end if;

  select * into invitation from public.invited_emails where email = user_email;
  if not found then
    return false;
  end if;

  insert into public.students (id, email, is_admin)
  values ((select auth.uid()), user_email, invitation.is_admin)
  on conflict (id) do nothing;

  return true;
end;
$$;

revoke all on function public.claim_invitation() from public, anon;
grant execute on function public.claim_invitation() to authenticated;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- A Student can read their own record. Reading other Students arrives with
-- Erasmus Stays (ticket 02).
create policy "students read own record"
  on public.students for select
  to authenticated
  using (id = (select auth.uid()));

-- Only the Admin can see and manage invitations.
create policy "admin manages invitations"
  on public.invited_emails for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
