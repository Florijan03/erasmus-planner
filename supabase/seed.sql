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

-- Petra: the rough edges of the overview on a computer — a stay of ten
-- months, many Trips (two in one month, one without dates, a long name),
-- many Costs with long names and large amounts, some months paid.
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, email_change, email_change_token_new, recovery_token)
values ('00000000-0000-0000-0000-000000000000', 'a5eed000-0000-4000-8000-000000000004', 'authenticated', 'authenticated',
  'petra@erasmus.test', extensions.crypt('lokalna-lozinka-1', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a5eed000-0000-4000-8000-000000000004', 'a5eed000-0000-4000-8000-000000000004',
  '{"sub":"a5eed000-0000-4000-8000-000000000004","email":"petra@erasmus.test","email_verified":true}', 'email', now(), now(), now());
insert into public.invited_emails (email, is_admin) values ('petra@erasmus.test', false);
insert into public.students (id, email, is_admin, display_name)
values ('a5eed000-0000-4000-8000-000000000004', 'petra@erasmus.test', false, 'Petra');
insert into public.erasmus_stays (id, city, arrives_on, departs_on)
values ('b5eed000-0000-4000-8000-000000000003', 'Barcelona', '2026-09-01', '2027-06-30');
insert into public.stay_students (stay_id, student_id)
values ('b5eed000-0000-4000-8000-000000000003', 'a5eed000-0000-4000-8000-000000000004');

insert into public.costs (stay_id, created_by, name, amount_cents, category_id, recurrence, start_month, end_month, month, sharing)
select 'b5eed000-0000-4000-8000-000000000003', 'a5eed000-0000-4000-8000-000000000004', c.name, c.cents,
  (select id from public.categories where kind = 'built_in' and scope = 'stay' and name = c.category),
  c.recurrence, c.start_month, c.end_month, c.month, 'personal'
from (values
  ('Najam stana u Gràciji s pogledom na Sagradu Famíliju', 72000, 'Stanovanje', 'monthly', null, null, null),
  ('Režije (struja, voda, plin)', 6500, 'Stanovanje', 'monthly', null, null, null),
  ('Polog za stan', 144000, 'Stanovanje', 'one_off', null, null, '2026-09'),
  ('Namirnice', 22000, 'Namirnice', 'monthly', null, null, null),
  ('Mjesečna karta T-usual', 4000, 'Prijevoz', 'monthly', null, null, null),
  ('Mobitel', 1500, 'Mobitel i internet', 'monthly', null, null, null),
  ('Teretana', 3990, 'Ostalo', 'monthly', '2026-10', '2027-05', null),
  ('Zdravstveno osiguranje za cijelu godinu', 38900, 'Zdravlje i osiguranje', 'one_off', null, null, '2026-09'),
  ('Upisnina i školarina', 1234567, 'Studij', 'one_off', null, null, '2026-09'),
  ('Laptop', 129900, 'Stvari za stan', 'one_off', null, null, '2026-11'),
  ('Koncert u Palau de la Música', 6500, 'Izlasci', 'one_off', null, null, '2026-12'),
  ('Večera za rođendan', 8750, 'Jelo vani', 'one_off', null, null, '2027-03'),
  ('Tečaj katalonskog', 15000, 'Studij', 'monthly', '2027-02', '2027-04', null),
  ('Ljetni smještaj (prije povratka)', 0, 'Stanovanje', 'one_off', null, null, '2027-06')
) as c (name, cents, category, recurrence, start_month, end_month, month)
where c.cents > 0;

insert into public.trips (id, stay_id, created_by, name, starts_on, ends_on, day_count, place_name, place_country, place_lat, place_lng) values
  ('d5eed000-0000-4000-8000-000000000011', 'b5eed000-0000-4000-8000-000000000003', 'a5eed000-0000-4000-8000-000000000004', 'Girona', '2026-10-03', '2026-10-04', null, 'Girona', 'Španjolska', 41.9794, 2.8214),
  ('d5eed000-0000-4000-8000-000000000012', 'b5eed000-0000-4000-8000-000000000003', 'a5eed000-0000-4000-8000-000000000004', 'Montserrat', '2026-10-18', '2026-10-18', null, 'Montserrat', 'Španjolska', 41.5934, 1.8376),
  ('d5eed000-0000-4000-8000-000000000013', 'b5eed000-0000-4000-8000-000000000003', 'a5eed000-0000-4000-8000-000000000004', 'Pariz', '2026-11-12', '2026-11-16', null, 'Pariz', 'Francuska', 48.8566, 2.3522),
  ('d5eed000-0000-4000-8000-000000000014', 'b5eed000-0000-4000-8000-000000000003', 'a5eed000-0000-4000-8000-000000000004', 'Božić kod kuće u Zagrebu i Novom Vinodolskom', '2026-12-20', '2027-01-06', null, 'Zagreb', 'Hrvatska', 45.8150, 15.9819),
  ('d5eed000-0000-4000-8000-000000000015', 'b5eed000-0000-4000-8000-000000000003', 'a5eed000-0000-4000-8000-000000000004', 'Valencia Fallas', '2027-03-15', '2027-03-19', null, 'Valencia', 'Španjolska', 39.4699, -0.3763),
  ('d5eed000-0000-4000-8000-000000000016', 'b5eed000-0000-4000-8000-000000000003', 'a5eed000-0000-4000-8000-000000000004', 'Mallorca', '2027-05-01', '2027-05-04', null, 'Palma', 'Španjolska', 39.5696, 2.6502),
  ('d5eed000-0000-4000-8000-000000000017', 'b5eed000-0000-4000-8000-000000000003', 'a5eed000-0000-4000-8000-000000000004', 'Sitges', '2027-05-22', '2027-05-22', null, 'Sitges', 'Španjolska', 41.2371, 1.8059),
  ('d5eed000-0000-4000-8000-000000000018', 'b5eed000-0000-4000-8000-000000000003', 'a5eed000-0000-4000-8000-000000000004', 'Andaluzija', null, null, 7, null, null, null, null),
  ('d5eed000-0000-4000-8000-000000000019', 'b5eed000-0000-4000-8000-000000000003', 'a5eed000-0000-4000-8000-000000000004', 'Lisabon i Porto', '2027-04-08', '2027-04-14', null, 'Lisabon', 'Portugal', 38.7223, -9.1393);

insert into public.trip_participants (trip_id, student_id)
select id, 'a5eed000-0000-4000-8000-000000000004' from public.trips where stay_id = 'b5eed000-0000-4000-8000-000000000003';

insert into public.costs (stay_id, trip_id, created_by, name, amount_cents, category_id, recurrence, month, sharing)
select 'b5eed000-0000-4000-8000-000000000003', c.trip, 'a5eed000-0000-4000-8000-000000000004', c.name, c.cents,
  (select id from public.categories where kind = 'built_in' and scope = 'trip' and name = c.category), 'one_off', null, 'personal'
from (values
  ('d5eed000-0000-4000-8000-000000000011'::uuid, 'Vlak', 2400, 'Prijevoz'), ('d5eed000-0000-4000-8000-000000000011'::uuid, 'Hostel', 3500, 'Smještaj'),
  ('d5eed000-0000-4000-8000-000000000012'::uuid, 'Žičara i vlak', 3200, 'Prijevoz'),
  ('d5eed000-0000-4000-8000-000000000013'::uuid, 'Let Barcelona – Pariz', 14900, 'Prijevoz'), ('d5eed000-0000-4000-8000-000000000013'::uuid, 'Apartman na Montmartreu', 42000, 'Smještaj'), ('d5eed000-0000-4000-8000-000000000013'::uuid, 'Louvre', 2200, 'Hrana'),
  ('d5eed000-0000-4000-8000-000000000014'::uuid, 'Let za Zagreb i natrag', 23800, 'Prijevoz'),
  ('d5eed000-0000-4000-8000-000000000015'::uuid, 'Bus', 3000, 'Prijevoz'),
  ('d5eed000-0000-4000-8000-000000000016'::uuid, 'Trajekt', 9800, 'Prijevoz'), ('d5eed000-0000-4000-8000-000000000016'::uuid, 'Hotel', 31000, 'Smještaj'),
  ('d5eed000-0000-4000-8000-000000000019'::uuid, 'Let', 12000, 'Prijevoz'), ('d5eed000-0000-4000-8000-000000000019'::uuid, 'Hosteli', 21000, 'Smještaj')
) as c (trip, name, cents, category);

-- Paid: all of September, the rent of October and November.
insert into public.cost_payments (cost_id, student_id, month)
select k.id, 'a5eed000-0000-4000-8000-000000000004', case when k.recurrence = 'monthly' then '2026-09' end
from public.costs k
where k.stay_id = 'b5eed000-0000-4000-8000-000000000003' and k.trip_id is null
  and (k.recurrence = 'monthly' and k.start_month is null or k.month = '2026-09');
insert into public.cost_payments (cost_id, student_id, month)
select k.id, 'a5eed000-0000-4000-8000-000000000004', m.month
from public.costs k cross join (values ('2026-10'), ('2026-11')) as m (month)
where k.name like 'Najam stana%';
