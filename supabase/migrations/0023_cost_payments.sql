-- What a Student has paid of their Costs: a Monthly Cost month by month, a
-- One-off Cost (and so every Trip Cost) once, with no month. Each Student
-- ticks only their own part, and only of a Cost they can see.
create table public.cost_payments (
  id uuid primary key default gen_random_uuid(),
  cost_id uuid not null references public.costs (id) on delete cascade,
  student_id uuid not null default auth.uid() references public.students (id) on delete cascade,
  month text check (month is null or month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  created_at timestamptz not null default now()
);

create unique index cost_payments_once on public.cost_payments (cost_id, student_id, coalesce(month, ''));
create index cost_payments_student on public.cost_payments (student_id);

alter table public.cost_payments enable row level security;

create policy "students read what they paid"
  on public.cost_payments for select
  to authenticated
  using ((select public.is_invited()) and student_id = (select auth.uid()));

-- The Cost is looked up through its own Row Level Security, so it must be one
-- the Student can see.
create policy "students tick their costs as paid"
  on public.cost_payments for insert
  to authenticated
  with check (
    (select public.is_invited())
    and student_id = (select auth.uid())
    and exists (select 1 from public.costs c where c.id = cost_id)
  );

create policy "students untick their costs"
  on public.cost_payments for delete
  to authenticated
  using ((select public.is_invited()) and student_id = (select auth.uid()));

grant select, insert, delete on public.cost_payments to authenticated;
