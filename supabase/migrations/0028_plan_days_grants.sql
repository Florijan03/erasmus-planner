-- Anyone on a Trip moves its plan's items between days and, without dates,
-- changes how many days it is planned for (see 0027_plan_days).
grant update (day) on public.trip_plan_items to authenticated;
grant update (day_count) on public.trips to authenticated;
