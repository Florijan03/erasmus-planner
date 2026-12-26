-- A Cost's name is optional: without one it is called after its Category
-- (worked out when reading, so it follows the Category's name).
alter table public.costs alter column name drop not null;
alter table public.costs drop constraint if exists costs_name_check;
alter table public.costs add constraint costs_name_check
  check (name is null or length(trim(name)) > 0);
