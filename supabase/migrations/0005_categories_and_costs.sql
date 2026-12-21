-- Categories and Costs. For now only Built-in Categories and Personal Costs;
-- Personal and Shared Categories, Shared Costs, Trips and the Bin come later.

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  kind text not null check (kind in ('built_in', 'personal', 'shared')),
  -- Which starting set a Built-in Category belongs to.
  scope text not null default 'stay' check (scope in ('stay', 'trip')),
  owner_id uuid references public.students (id) on delete cascade,
  -- "Ostalo", the fallback, can never be deleted.
  is_protected boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  check ((kind = 'built_in') = (owner_id is null))
);

insert into public.categories (name, kind, scope, is_protected, position) values
  ('Stanovanje', 'built_in', 'stay', false, 1),
  ('Namirnice', 'built_in', 'stay', false, 2),
  ('Jelo vani', 'built_in', 'stay', false, 3),
  ('Prijevoz', 'built_in', 'stay', false, 4),
  ('Mobitel i internet', 'built_in', 'stay', false, 5),
  ('Izlasci', 'built_in', 'stay', false, 6),
  ('Stvari za stan', 'built_in', 'stay', false, 7),
  ('Zdravlje i osiguranje', 'built_in', 'stay', false, 8),
  ('Studij', 'built_in', 'stay', false, 9),
  ('Ostalo', 'built_in', 'stay', true, 100),
  ('Prijevoz', 'built_in', 'trip', false, 1),
  ('Smještaj', 'built_in', 'trip', false, 2),
  ('Hrana', 'built_in', 'trip', false, 3),
  ('Piće', 'built_in', 'trip', false, 4),
  ('Ulaznice i aktivnosti', 'built_in', 'trip', false, 5),
  ('Ostalo', 'built_in', 'trip', true, 100);

-- A month as "2026-09", the same shape the Plan module uses.
create domain public.month_key as text
  check (value ~ '^\d{4}-(0[1-9]|1[0-2])$');

create table public.costs (
  id uuid primary key default gen_random_uuid(),
  stay_id uuid not null references public.erasmus_stays (id) on delete cascade,
  created_by uuid not null default auth.uid() references public.students (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  amount_cents integer not null check (amount_cents >= 0),
  category_id uuid not null references public.categories (id),
  note text,
  recurrence text not null check (recurrence in ('monthly', 'one_off')),
  -- Monthly: optional start and end month (none means the whole stay).
  start_month public.month_key,
  end_month public.month_key,
  -- One-off: the month it is paid in.
  month public.month_key,
  sharing text not null default 'personal' check (sharing in ('personal')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((recurrence = 'one_off') = (month is not null)),
  check (recurrence = 'monthly' or (start_month is null and end_month is null)),
  check (start_month is null or end_month is null or start_month <= end_month)
);

create index costs_stay_id on public.costs (stay_id);
create index costs_created_by on public.costs (created_by);

alter table public.categories enable row level security;
alter table public.costs enable row level security;

create policy "students read built-in categories"
  on public.categories for select
  to authenticated
  using (kind = 'built_in' and (select public.is_invited()));

-- A Personal Cost is visible to and changeable by its owner only.
create policy "owners read their personal costs"
  on public.costs for select
  to authenticated
  using (created_by = (select auth.uid()) and (select public.is_invited()));

create policy "students add personal costs to their stay"
  on public.costs for insert
  to authenticated
  with check (
    created_by = (select auth.uid())
    and (select public.is_invited())
    and public.is_stay_member(stay_id)
    and exists (select 1 from public.categories c where c.id = category_id)
  );

create policy "owners edit their personal costs"
  on public.costs for update
  to authenticated
  using (created_by = (select auth.uid()) and (select public.is_invited()))
  with check (
    created_by = (select auth.uid())
    and public.is_stay_member(stay_id)
    and exists (select 1 from public.categories c where c.id = category_id)
  );

create policy "owners delete their personal costs"
  on public.costs for delete
  to authenticated
  using (created_by = (select auth.uid()) and (select public.is_invited()));

grant select on public.categories to authenticated;
grant select, insert, update, delete on public.costs to authenticated;
