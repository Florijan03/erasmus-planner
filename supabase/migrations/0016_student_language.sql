-- The language each Student uses the app in: Croatian (default) or English.
-- A Student can change only their own.
alter table public.students
  add column language text not null default 'hr' check (language in ('hr', 'en'));

grant update (language) on public.students to authenticated;
