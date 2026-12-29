-- A Trip's plan by day. With dates a Trip's days follow from them; without,
-- it says how many days it is planned for. An item is in one day (1 is the
-- first) or in none yet.
alter table public.trips add column day_count smallint check (day_count between 1 and 30);
alter table public.trip_plan_items add column day smallint check (day >= 1);

-- A Trip with fewer days than before (new dates, or fewer days planned): the
-- items of the days that are gone are left without a day; nothing is deleted.
create function public.plan_days_fit() returns trigger
language plpgsql as $$
declare
  days int := case
    when new.starts_on is not null and new.ends_on is not null then new.ends_on - new.starts_on + 1
    else coalesce(new.day_count, 1)
  end;
begin
  update public.trip_plan_items set day = null where trip_id = new.id and day > days;
  return new;
end;
$$;

create trigger plan_days_fit
  after update of starts_on, ends_on, day_count on public.trips
  for each row execute function public.plan_days_fit();
