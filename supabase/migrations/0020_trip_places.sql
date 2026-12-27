-- Where a Trip goes, for the map: confirmed by a Participant when the Trip is
-- saved ("Je li to Lisabon, Portugal?"). place_skipped records "no place", so
-- the question isn't asked again.
alter table public.trips
  add column place_name text check (place_name is null or length(trim(place_name)) > 0),
  add column place_country text,
  add column place_lat double precision check (place_lat is null or place_lat between -90 and 90),
  add column place_lng double precision check (place_lng is null or place_lng between -180 and 180),
  add column place_skipped boolean not null default false,
  add constraint trips_place_complete check (
    (place_name is null and place_lat is null and place_lng is null)
    or (place_name is not null and place_lat is not null and place_lng is not null)
  );

grant update (place_name, place_country, place_lat, place_lng, place_skipped) on public.trips to authenticated;
