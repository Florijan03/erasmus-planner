"""Who sees and changes what, straight through the local Supabase API with
each made-up Student's own session (as the app's browser code would): one
Student must neither see nor change another's data."""

import json
import urllib.error
import urllib.request
from pathlib import Path

from lib import IVA_RENT, RENT, SEVILLA, Results, guard_local, reset_db, sql

ROOT = Path(__file__).resolve().parents[2]
env = dict(l.split("=", 1) for l in (ROOT / ".env.development.local").read_text().splitlines() if "=" in l and not l.startswith("#"))
API = env["NEXT_PUBLIC_SUPABASE_URL"]
KEY = env["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"]
assert API.startswith("http://127.0.0.1"), API


def call(method, path, token=None, body=None, prefer="return=representation"):
    req = urllib.request.Request(API + path, method=method, data=json.dumps(body).encode() if body is not None else None)
    req.add_header("apikey", KEY)
    req.add_header("Content-Type", "application/json")
    req.add_header("Prefer", prefer)
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    try:
        with urllib.request.urlopen(req) as r:
            text = r.read().decode()
            return r.status, json.loads(text) if text else None
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()[:300]


def token(who):
    status, data = call("POST", "/auth/v1/token?grant_type=password", body={"email": f"{who}@erasmus.test", "password": "lokalna-lozinka-1"})
    assert status == 200, data
    return data["access_token"]


guard_local()
reset_db()
r = Results("rls")
ana, marko, iva = token("ana"), token("marko"), token("iva")
ANA_ID, MARKO_ID = "a5eed000-0000-4000-8000-000000000001", "a5eed000-0000-4000-8000-000000000002"

names = lambda rows: sorted(x.get("name") or x.get("city") or x.get("email") for x in rows) if isinstance(rows, list) else rows

# Reading
_, rows = call("GET", "/rest/v1/costs?select=name", iva)
r.check("Iva sees only her own Costs", names(rows) == ["Ivin najam"], names(rows))
_, rows = call("GET", "/rest/v1/erasmus_stays?select=city", iva)
r.check("Iva sees only her stay", names(rows) == ["Lisabon"], names(rows))
_, rows = call("GET", "/rest/v1/trips?select=name", iva)
r.check("Iva sees no Trips of others", rows == [], names(rows))
_, rows = call("GET", "/rest/v1/trip_plan_items?select=name", iva)
r.check("Iva sees no plan of others", rows == [], names(rows))
_, rows = call("GET", "/rest/v1/students?select=email", iva)
r.check("Iva sees no other Students", names(rows) == ["iva@erasmus.test"], names(rows))
_, rows = call("GET", "/rest/v1/invited_emails?select=email", iva)
r.check("Iva cannot read the invitations", rows == [], rows)
_, rows = call("GET", "/rest/v1/costs?select=name", marko)
r.check("Marko sees the shared and Trip Costs, not Ana's personal ones", names(rows) == sorted(["Hostel u Triani", "Internet u stanu", "Teretana", "Vlak Valencia – Sevilla"]), names(rows))
_, rows = call("GET", f"/rest/v1/costs?select=name&id=eq.{IVA_RENT}", ana)
r.check("Ana (Admin) does not see Iva's Costs either", rows == [], rows)

# Changing
_, rows = call("PATCH", f"/rest/v1/costs?id=eq.{RENT}", iva, {"amount_cents": 1})
r.check("Iva cannot change Ana's Cost", rows == [] or isinstance(rows, str), rows)
r.check("… and it is unchanged in the database", sql(f"select amount_cents from costs where id = '{RENT}'") == "45000")
_, rows = call("PATCH", f"/rest/v1/costs?id=eq.{RENT}", marko, {"amount_cents": 1})
r.check("Marko cannot change Ana's personal Cost", rows == [] or isinstance(rows, str), rows)
_, rows = call("DELETE", f"/rest/v1/costs?id=eq.{RENT}", iva)
r.check("Iva cannot delete Ana's Cost", sql(f"select count(*) from costs where id = '{RENT}'") == "1", rows)
status, rows = call("POST", "/rest/v1/costs", iva, {
    "stay_id": "b5eed000-0000-4000-8000-000000000001", "name": "Uljez", "amount_cents": 100,
    "category_id": sql("select id from categories where kind='built_in' and scope='stay' and name='Ostalo'"), "recurrence": "monthly"})
r.check("Iva cannot add a Cost to Ana's stay", status >= 400 and sql("select count(*) from costs where name = 'Uljez'") == "0", f"{status} {rows}")
_, rows = call("PATCH", f"/rest/v1/trips?id=eq.{SEVILLA}", iva, {"name": "Hack"})
r.check("Iva cannot rename Ana's Trip", sql(f"select name from trips where id = '{SEVILLA}'") == "Sevilla", rows)
_, rows = call("PATCH", f"/rest/v1/trip_plan_items?trip_id=eq.{SEVILLA}", iva, {"day": 3})
r.check("Iva cannot move Sevilla's plan", sql(f"select count(*) from trip_plan_items where trip_id = '{SEVILLA}' and day = 3") == "1", rows)
status, rows = call("POST", "/rest/v1/trip_participants", iva, {"trip_id": SEVILLA, "student_id": "a5eed000-0000-4000-8000-000000000003"})
r.check("Iva cannot add herself to Ana's Trip", status >= 400, f"{status} {rows}")
_, rows = call("PATCH", f"/rest/v1/students?id=eq.{ANA_ID}", marko, {"display_name": "Hack"})
r.check("Marko cannot rename Ana", sql(f"select display_name from students where id = '{ANA_ID}'") == "Ana", rows)

# Becoming Admin (see the grants finding in PROVJERA.md)
status, rows = call("PATCH", f"/rest/v1/students?id=eq.{MARKO_ID}", marko, {"is_admin": True})
made_admin = sql(f"select is_admin from students where id = '{MARKO_ID}'") == "t"
r.check("Marko cannot make himself Admin", not made_admin, f"{status} {rows}")
status, rows = call("POST", "/rest/v1/invited_emails", marko, {"email": "uljez@erasmus.test", "is_admin": True})
r.check("A Student cannot invite anyone (or does so only as an Admin)", (status >= 400) != made_admin or not made_admin, f"{status} {rows}")

# Without a session
_, rows = call("GET", "/rest/v1/costs?select=name")
r.check("Without signing in nothing is readable", rows == [] or isinstance(rows, str), rows)

reset_db()
raise SystemExit(1 if r.save() else 0)
