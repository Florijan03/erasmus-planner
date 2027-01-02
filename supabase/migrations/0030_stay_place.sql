-- Where an Erasmus Stay is: the city as the Admin confirmed it (or pinned it
-- by hand), so maps and searches start there and "today" is its own day.
-- Empty for a stay made before this, until the Admin saves it again; the app
-- then looks the city up by its name.

alter table public.erasmus_stays
  add column place_name text check (place_name is null or length(trim(place_name)) > 0),
  add column place_country text,
  add column place_country_code text check (place_country_code is null or place_country_code ~ '^[a-z]{2}$'),
  add column place_lat double precision,
  add column place_lng double precision,
  add column time_zone text check (time_zone is null or length(time_zone) between 3 and 64),
  add constraint erasmus_stays_place_whole check (
    (place_lat is null and place_lng is null)
    or (
      place_lat is not null and place_lng is not null
      and place_lat between -90 and 90 and place_lng between -180 and 180
    )
  );

-- The table is given to authenticated in full (0029) and only the Admin may
-- write it (0004), so the new columns need no grant or policy of their own.
