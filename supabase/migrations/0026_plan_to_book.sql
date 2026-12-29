-- A plan item can be marked as still to book, before it is booked.
alter table public.trip_plan_items drop constraint trip_plan_items_status_check;
alter table public.trip_plan_items add constraint trip_plan_items_status_check
  check (status in ('want', 'to_book', 'booked', 'done'));
