-- The Trip Cost a plan item was turned into, so the item offers editing that
-- Cost instead of making another. Cleared if the Cost is deleted for good.
alter table public.trip_plan_items
  add column cost_id uuid references public.costs (id) on delete set null;

grant update (cost_id) on public.trip_plan_items to authenticated;
