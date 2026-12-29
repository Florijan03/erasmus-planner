-- A plan item can sit on the map: an optional point, found by its name or put
-- there by hand. Everyone on the Trip sees and moves it, like the rest of the plan.
alter table public.trip_plan_items
  add column place_lat double precision,
  add column place_lng double precision,
  add constraint trip_plan_items_place check (
    (place_lat is null and place_lng is null)
    or (place_lat between -90 and 90 and place_lng between -180 and 180)
  );
grant update (place_lat, place_lng) on public.trip_plan_items to authenticated;
