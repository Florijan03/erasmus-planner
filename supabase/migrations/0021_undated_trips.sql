-- A Trip can be planned before its dates are known: both dates empty, or both
-- set. Until it has dates its Costs count in no month (the Plan module).
alter table public.trips alter column starts_on drop not null;
alter table public.trips alter column ends_on drop not null;
alter table public.trips
  add constraint trips_dates_together check ((starts_on is null) = (ends_on is null));
