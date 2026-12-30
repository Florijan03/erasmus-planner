-- Made-up data for the LOCAL database only: `supabase start` and
-- `supabase db reset` load it after the migrations. Never run it elsewhere.
--
-- Ana (Admin) and Marko share a stay in Valencia, with Costs, a shared Cost,
-- a Trip to Sevilla with its plan by day, and a Trip without dates. Iva has a
-- stay of her own in Lisabon: what she sees must stay apart from the others.
-- They sign in at /razvoj/prijava?kao=ana (or marko, iva) with the password
-- below, which src/lib/devLogin.ts also holds.

-- Students
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, email_change, email_change_token_new, recovery_token)
select '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
  extensions.crypt('lokalna-lozinka-1', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
from (values
  ('a5eed000-0000-4000-8000-000000000001'::uuid, 'ana@erasmus.test'),
  ('a5eed000-0000-4000-8000-000000000002'::uuid, 'marko@erasmus.test'),
  ('a5eed000-0000-4000-8000-000000000003'::uuid, 'iva@erasmus.test')
) as u (id, email);

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text, jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
  'email', now(), now(), now()
from auth.users u where u.email like '%@erasmus.test';

insert into public.invited_emails (email, is_admin) values
  ('ana@erasmus.test', true),
  ('marko@erasmus.test', false),
  ('iva@erasmus.test', false);

insert into public.students (id, email, is_admin, display_name) values
  ('a5eed000-0000-4000-8000-000000000001', 'ana@erasmus.test', true, 'Ana'),
  ('a5eed000-0000-4000-8000-000000000002', 'marko@erasmus.test', false, 'Marko'),
  ('a5eed000-0000-4000-8000-000000000003', 'iva@erasmus.test', false, 'Iva');

-- Stays
insert into public.erasmus_stays (id, city, arrives_on, departs_on) values
  ('b5eed000-0000-4000-8000-000000000001', 'Valencia', '2026-09-02', '2027-01-20'),
  ('b5eed000-0000-4000-8000-000000000002', 'Lisabon', '2026-09-15', '2027-02-10');

insert into public.stay_students (stay_id, student_id) values
  ('b5eed000-0000-4000-8000-000000000001', 'a5eed000-0000-4000-8000-000000000001'),
  ('b5eed000-0000-4000-8000-000000000001', 'a5eed000-0000-4000-8000-000000000002'),
  ('b5eed000-0000-4000-8000-000000000002', 'a5eed000-0000-4000-8000-000000000003');

-- Costs of the stay
insert into public.costs (id, stay_id, created_by, name, amount_cents, category_id, recurrence, start_month, end_month, month, sharing, split_mode, note)
select c.id, c.stay_id, c.created_by, c.name, c.amount_cents,
  (select id from public.categories where kind = 'built_in' and scope = 'stay' and name = c.category),
  c.recurrence, c.start_month, c.end_month, c.month, c.sharing, c.split_mode, c.note
from (values
  ('c5eed000-0000-4000-8000-000000000001'::uuid, 'b5eed000-0000-4000-8000-000000000001'::uuid, 'a5eed000-0000-4000-8000-000000000001'::uuid,
    'Najam sobe', 45000, 'Stanovanje', 'monthly', null, null, null, 'personal', null, 'Plaća se do 5. u mjesecu'),
  ('c5eed000-0000-4000-8000-000000000002'::uuid, 'b5eed000-0000-4000-8000-000000000001'::uuid, 'a5eed000-0000-4000-8000-000000000001'::uuid,
    'Internet u stanu', 3000, 'Mobitel i internet', 'monthly', null, null, null, 'shared', 'equal', null),
  ('c5eed000-0000-4000-8000-000000000003'::uuid, 'b5eed000-0000-4000-8000-000000000001'::uuid, 'a5eed000-0000-4000-8000-000000000001'::uuid,
    'Udžbenik iz španjolskog', 3450, 'Studij', 'one_off', null, null, '2026-10', 'personal', null, null),
  ('c5eed000-0000-4000-8000-000000000004'::uuid, 'b5eed000-0000-4000-8000-000000000001'::uuid, 'a5eed000-0000-4000-8000-000000000002'::uuid,
    'Teretana', 2500, 'Ostalo', 'monthly', '2026-10', '2026-12', null, 'personal', null, null),
  ('c5eed000-0000-4000-8000-000000000005'::uuid, 'b5eed000-0000-4000-8000-000000000002'::uuid, 'a5eed000-0000-4000-8000-000000000003'::uuid,
    'Ivin najam', 52000, 'Stanovanje', 'monthly', null, null, null, 'personal', null, 'Samo Iva ovo smije vidjeti')
) as c (id, stay_id, created_by, name, amount_cents, category, recurrence, start_month, end_month, month, sharing, split_mode, note);

insert into public.cost_shares (cost_id, student_id, value) values
  ('c5eed000-0000-4000-8000-000000000002', 'a5eed000-0000-4000-8000-000000000001', null),
  ('c5eed000-0000-4000-8000-000000000002', 'a5eed000-0000-4000-8000-000000000002', null);

-- Trips: Sevilla (13.–15. 11. 2026., both, with a plan by day) and Lisabon
-- (no dates yet, planned for 4 days, Ana alone).
insert into public.trips (id, stay_id, created_by, name, starts_on, ends_on, day_count,
  place_name, place_country, place_lat, place_lng) values
  ('d5eed000-0000-4000-8000-000000000001', 'b5eed000-0000-4000-8000-000000000001', 'a5eed000-0000-4000-8000-000000000001',
    'Sevilla', '2026-11-13', '2026-11-15', null, 'Sevilla', 'Španjolska', 37.3891, -5.9845),
  ('d5eed000-0000-4000-8000-000000000002', 'b5eed000-0000-4000-8000-000000000001', 'a5eed000-0000-4000-8000-000000000001',
    'Lisabon', null, null, 4, null, null, null, null);

insert into public.trip_participants (trip_id, student_id) values
  ('d5eed000-0000-4000-8000-000000000001', 'a5eed000-0000-4000-8000-000000000001'),
  ('d5eed000-0000-4000-8000-000000000001', 'a5eed000-0000-4000-8000-000000000002'),
  ('d5eed000-0000-4000-8000-000000000002', 'a5eed000-0000-4000-8000-000000000001');

insert into public.costs (id, stay_id, trip_id, created_by, name, amount_cents, category_id, recurrence, month, sharing, split_mode)
select c.id, 'b5eed000-0000-4000-8000-000000000001', 'd5eed000-0000-4000-8000-000000000001', c.created_by, c.name, c.amount_cents,
  (select id from public.categories where kind = 'built_in' and scope = 'trip' and name = c.category),
  'one_off', null, c.sharing, c.split_mode -- a Trip's Cost takes its month from the Trip
from (values
  ('c5eed000-0000-4000-8000-000000000011'::uuid, 'a5eed000-0000-4000-8000-000000000001'::uuid, 'Vlak Valencia – Sevilla', 6890, 'Prijevoz', 'per_person', null),
  ('c5eed000-0000-4000-8000-000000000012'::uuid, 'a5eed000-0000-4000-8000-000000000001'::uuid, 'Hostel u Triani', 9000, 'Smještaj', 'shared', 'equal')
) as c (id, created_by, name, amount_cents, category, sharing, split_mode);

insert into public.cost_shares (cost_id, student_id, value) values
  ('c5eed000-0000-4000-8000-000000000011', 'a5eed000-0000-4000-8000-000000000001', null),
  ('c5eed000-0000-4000-8000-000000000011', 'a5eed000-0000-4000-8000-000000000002', null),
  ('c5eed000-0000-4000-8000-000000000012', 'a5eed000-0000-4000-8000-000000000001', null),
  ('c5eed000-0000-4000-8000-000000000012', 'a5eed000-0000-4000-8000-000000000002', null);

-- The plan of Sevilla, by day
insert into public.trip_plan_items (trip_id, created_by, kind, name, note, url, status, day, place_lat, place_lng) values
  ('d5eed000-0000-4000-8000-000000000001', 'a5eed000-0000-4000-8000-000000000001', 'visit', 'Real Alcázar', 'Ulaznice kupiti online', 'https://www.alcazarsevilla.org', 'booked', 1, 37.3831, -5.9902),
  ('d5eed000-0000-4000-8000-000000000001', 'a5eed000-0000-4000-8000-000000000001', 'try', 'Flamenco u Triani', null, null, 'to_book', 1, null, null),
  ('d5eed000-0000-4000-8000-000000000001', 'a5eed000-0000-4000-8000-000000000002', 'visit', 'Plaza de España', null, null, 'want', 2, 37.3772, -5.9869),
  ('d5eed000-0000-4000-8000-000000000001', 'a5eed000-0000-4000-8000-000000000002', 'visit', 'Setas de Sevilla', 'Za zalazak sunca', null, 'done', 2, 37.3934, -5.9918),
  ('d5eed000-0000-4000-8000-000000000001', 'a5eed000-0000-4000-8000-000000000001', 'eat', 'Bar El Comercio', 'Churros ujutro', null, 'want', 2, null, null),
  ('d5eed000-0000-4000-8000-000000000001', 'a5eed000-0000-4000-8000-000000000001', 'other', 'Ponijeti punjač za vlak', null, null, 'done', 3, null, null),
  ('d5eed000-0000-4000-8000-000000000001', 'a5eed000-0000-4000-8000-000000000002', 'visit', 'Casa de Pilatos', null, null, 'want', null, null, null);
