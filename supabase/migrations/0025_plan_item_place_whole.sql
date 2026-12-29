-- A plan item's place is a whole point or none: the first check let a point
-- with one half missing through (a null makes the check unknown, which passes).
alter table public.trip_plan_items drop constraint trip_plan_items_place;
alter table public.trip_plan_items add constraint trip_plan_items_place check (
  (place_lat is null and place_lng is null)
  or (
    place_lat is not null and place_lng is not null
    and place_lat between -90 and 90 and place_lng between -180 and 180
  )
);
