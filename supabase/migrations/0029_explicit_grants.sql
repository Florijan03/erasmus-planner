-- Who may read and change what follows these migrations alone, never a
-- project's defaults. A Supabase project may give every new table to `anon`
-- and `authenticated` in full (a local one does): a Student could then set
-- students.is_admin on their own row, which "students change their own name"
-- lets them update. So everything is taken away, then given back exactly as
-- 0003–0028 give it, and tables made later get nothing until a migration
-- grants it.

revoke all on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;

grant select on public.students to authenticated;
grant update (display_name, language) on public.students to authenticated;

grant select, insert, update, delete on public.invited_emails to authenticated;
grant select, insert, update, delete on public.erasmus_stays to authenticated;
grant select, insert, update, delete on public.stay_students to authenticated;

grant select, insert, delete on public.categories to authenticated;
grant update (name, kind) on public.categories to authenticated;
grant select, insert, delete on public.category_participants to authenticated;

grant select, insert on public.costs to authenticated;
grant update (
  name, amount_cents, category_id, note, recurrence, start_month, end_month, month,
  sharing, split_mode, updated_at, is_private, url
) on public.costs to authenticated;
grant select, insert, update, delete on public.cost_shares to authenticated;
grant select, insert, delete on public.cost_payments to authenticated;

grant select, insert on public.trips to authenticated;
grant update (
  name, starts_on, ends_on, place_name, place_country, place_lat, place_lng, place_skipped, day_count
) on public.trips to authenticated;
grant select, insert on public.trip_participants to authenticated;

grant select, insert, delete on public.trip_plan_items to authenticated;
grant update (kind, name, note, url, status, cost_id, place_lat, place_lng, day) on public.trip_plan_items to authenticated;
