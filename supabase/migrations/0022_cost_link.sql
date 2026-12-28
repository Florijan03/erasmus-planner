-- A Cost can carry a link, e.g. the booking or the listing, like a Trip plan
-- item does.
alter table public.costs
  add column url text check (url is null or url ~* '^https?://');
grant update (url) on public.costs to authenticated;
