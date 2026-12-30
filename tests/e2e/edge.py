"""Rough edges: no data, a lot of data, long names, č ć ž š đ, odd amounts,
dates the wrong way round and over New Year, a double click on save, a slow
or no connection, a server error, an expired session and a map that does not
load. Each one says what the app did; a failure here is the app's, not the
test's."""

import re
import sys
import time

from lib import BASE, CHECK, OUT, SEVILLA, Results, browser, guard_local, new_page, reset_db, settle, sql

guard_local()
reset_db()
r = Results("edge")
only = sys.argv[1:]
want = lambda n: not only or n in only
ANA = "a5eed000-0000-4000-8000-000000000001"
STAY = "b5eed000-0000-4000-8000-000000000001"


def new_cost(page, name, amount, *, dbl=False):
    page.goto(f"{BASE}/trosak/novi")
    settle(page)
    page.fill("input[name=name]", name)
    page.fill("input[name=amount]", amount)
    page.locator("label:has(input[name=categoryId])").first.click()
    save = page.get_by_role("button", name="Spremi")
    if dbl:
        save.dblclick()
    else:
        save.click()
    page.wait_for_timeout(2500)
    settle(page)


def alert_text(page):
    alerts = page.locator("[role=alert], [aria-live=assertive], [aria-invalid=true] ~ *")
    return " | ".join(t.strip() for t in alerts.all_inner_texts() if t.strip())[:200]


def layout_ok(page):
    found = page.evaluate(CHECK)
    return found["sideways"] <= 0 and not found["cut"] and not found["past"], found


with browser() as b:
    page, watch = new_page(b, "ana", width=390)

    if want("amounts"):
        for amount, expect, label in [
            ("0", None, "iznos 0"),
            ("-5", None, "negativan iznos"),
            ("12,345", None, "tri decimale"),
            ("abc", None, "slova umjesto iznosa"),
            ("1.234,56", 123456, "tisuće s točkom, decimale sa zarezom"),
            ("99,90", 9990, "decimalni zarez"),
            ("99.90", 9990, "decimalna točka"),
            ("1.000.000", 100000000, "najveći dopušteni iznos (1.000.000 €)"),
            ("1.000.000,01", None, "iznos iznad 1.000.000 €"),
            ("30.000.000", None, "iznos veći nego što baza drži"),
        ]:
            name = f"Iznos {label}"
            new_cost(page, name, amount)
            saved = sql(f"select amount_cents from costs where name = '{name}'")
            shown = alert_text(page)
            still_on_form = "/trosak/novi" in page.url
            if expect is None:
                ok = saved == "" and still_on_form and bool(shown)
                r.check(f"{label} ({amount}): not saved, with a message", ok, f"saved={saved or '-'} url={page.url.replace(BASE, '')} message={shown or '(none)'}")
                print("      message:", shown or "(none)")
            else:
                r.check(f"{label} ({amount}): saved as {expect} cents", saved == str(expect), f"saved={saved or '-'} message={shown}")
        r.check("amounts: no errors in console or network", not watch.errors, watch.take())

    if want("double"):
        new_cost(page, "Dvostruki klik", "5,00", dbl=True)
        r.check("a double click on Spremi saves the Cost once", sql("select count(*) from costs where name = 'Dvostruki klik'") == "1",
                sql("select count(*) from costs where name = 'Dvostruki klik'"))
        page.goto(f"{BASE}/putovanje/{SEVILLA}?prikaz=plan")
        settle(page)
        page.locator(".add-cost:visible").first.click()
        d = page.get_by_role("dialog", name="Nova stavka")
        d.wait_for()
        d.get_by_placeholder(re.compile("npr", re.I)).first.fill("Dvaput dodano")
        d.get_by_role("button", name="Dodaj u plan").dblclick()
        page.wait_for_timeout(2500)
        r.check("a double click on Dodaj u plan adds the item once", sql("select count(*) from trip_plan_items where name = 'Dvaput dodano'") == "1",
                sql("select count(*) from trip_plan_items where name = 'Dvaput dodano'"))

    if want("names"):
        long = "Vrlo dugačak naziv troška koji nitko ne bi napisao ali netko hoće – šćžđč " * 2
        new_cost(page, long.strip(), "1,00")
        page.goto(f"{BASE}/troskovi")
        settle(page)
        ok, found = layout_ok(page)
        r.check("a very long Cost name does not break Troškovi (390 px)", ok, found)
        page.screenshot(path=str(OUT / "edge-long-name.png"))
        page.fill("input[type=search]", "šćžđ")
        page.wait_for_timeout(600)
        r.check("searching with č ć ž š đ finds the Cost", page.get_by_text(re.compile("šćžđč")).count() > 0)
        page.fill("input[type=search]", "ŠĆŽĐ")
        page.wait_for_timeout(600)
        r.check("… and in capitals too", page.get_by_text(re.compile("šćžđč")).count() > 0)
        sql(f"insert into trip_plan_items (trip_id, created_by, kind, name, day) values ('{SEVILLA}', '{ANA}', 'visit', '{('Muzej s jako dugim imenom đžćčš ' * 4).strip()}', 1)")
        page.goto(f"{BASE}/putovanje/{SEVILLA}?prikaz=plan")
        settle(page)
        ok, found = layout_ok(page)
        r.check("a very long plan item name does not break the plan (390 px)", ok, found)
        page.screenshot(path=str(OUT / "edge-long-plan.png"), full_page=True)

    if want("many"):
        sql(f"""insert into costs (stay_id, created_by, name, amount_cents, category_id, recurrence, month, sharing)
                select '{STAY}', '{ANA}', 'Kava ' || n, 150 + n, (select id from categories where kind='built_in' and scope='stay' and name='Jelo vani'), 'one_off',
                  (array['2026-09','2026-10','2026-11','2026-12','2027-01'])[1 + n % 5], 'personal' from generate_series(1, 400) n""")
        sql(f"""insert into trip_plan_items (trip_id, created_by, kind, name, day)
                select '{SEVILLA}', '{ANA}', (array['visit','eat','try','other'])[1 + n % 4], 'Mjesto ' || n, case when n % 4 = 0 then null else 1 + n % 3 end from generate_series(1, 120) n""")
        for path, label in [("/troskovi", "Troškovi with 400 more Costs"), ("/", "the overview with 400 more Costs"), (f"/putovanje/{SEVILLA}?prikaz=plan", "a plan of 127 items")]:
            t0 = time.time()
            page.goto(BASE + path)
            settle(page, 0)
            took = time.time() - t0
            ok, found = layout_ok(page)
            r.check(f"{label}: opens in {took:.1f} s, layout holds", took < 8 and ok, f"{took:.1f} s {found}")
        total = sql(f"select sum(amount_cents) from costs where name like 'Kava %'")
        r.check("the 400 Costs add up (database)", total == str(sum(150 + n for n in range(1, 401))), total)
        reset_db()
        page, watch = new_page(b, "ana", width=390)

    if want("empty"):
        sql("delete from costs where created_by = 'a5eed000-0000-4000-8000-000000000003'")
        p2, w2 = new_page(b, "iva", width=390)
        for path, label in [("/", "overview"), ("/troskovi", "Troškovi"), ("/putovanja", "Putovanja")]:
            p2.goto(BASE + path)
            settle(p2)
            text = p2.locator("main").first.inner_text()
            ok, found = layout_ok(p2)
            r.check(f"with no data, {label} says what to do and holds", ok and len(text) > 20, text[:160].replace("\n", " "))
            p2.screenshot(path=str(OUT / f"edge-empty-{label.lower()}.png"))
        r.check("empty: no errors", not w2.errors, w2.take())
        p2.context.close()
        reset_db()

    if want("dates"):
        # The Trip's dates come in hidden fields: sent the wrong way round, the server must refuse.
        page.goto(f"{BASE}/putovanje/novo")
        settle(page)
        page.get_by_placeholder("npr. Madrid").fill("Natraške")
        page.evaluate("""() => { document.querySelector('input[name=startsOn]').value = '2026-11-15'; document.querySelector('input[name=endsOn]').value = '2026-11-13'; }""")
        page.get_by_role("button", name="Napravi putovanje").click()
        page.wait_for_timeout(2500)
        r.check("a Trip ending before it starts is refused by the server, and the form keeps its name", sql("select count(*) from trips where name = 'Natraške'") == "0" and page.get_by_placeholder("npr. Madrid").input_value() == "Natraške", page.url.replace(BASE, ""))
        r.check("… with a message", bool(alert_text(page)) or page.get_by_text(re.compile("prije|kraj|datum", re.I)).count() > 0, alert_text(page))
        # Over New Year, picked on the calendar: 30. 12. 2026. – 2. 1. 2027.
        page.goto(f"{BASE}/putovanje/novo")
        settle(page)
        page.get_by_placeholder("npr. Madrid").fill("Doček u Madridu")
        page.get_by_role("button", name="Odaberi datume").click()
        for _ in range(12):
            if page.get_by_role("button", name="30. 12. 2026.", exact=True).count():
                break
            page.get_by_role("button", name=re.compile("Sljedeći|sljedeći")).first.click()
        page.get_by_role("button", name="30. 12. 2026.", exact=True).click()
        if not page.get_by_role("button", name="2. 1. 2027.", exact=True).count():
            page.get_by_role("button", name=re.compile("Sljedeći|sljedeći")).first.click()
        page.get_by_role("button", name="2. 1. 2027.", exact=True).click()
        done = page.get_by_role("button", name=re.compile("^(Gotovo|U redu|Potvrdi)"))
        if done.count():
            done.first.click()
        page.get_by_role("button", name="Napravi putovanje").click()
        page.wait_for_url(re.compile(r"/putovanje/[0-9a-f-]{36}"), timeout=15000)
        settle(page)
        r.check("a Trip over New Year is saved with its dates", sql("select starts_on || ' ' || ends_on from trips where name = 'Doček u Madridu'") == "2026-12-30 2027-01-02",
                sql("select starts_on || ' ' || ends_on from trips where name = 'Doček u Madridu'"))
        r.check("… and shows 3 nights", page.get_by_text(re.compile("3 noći")).count() > 0)
        page.keyboard.press("Escape")  # a new Trip first asks for its place
        page.wait_for_timeout(500)
        page.get_by_role("tab", name="Plan").click()
        page.wait_for_timeout(800)
        r.check("… and its plan has its 4 days (sri 30. 12. … sub 2. 1.)", all(page.get_by_role("button", name=n).count() for n in ["sri 30. 12.", "čet 31. 12.", "pet 1. 1.", "sub 2. 1."]))

    if want("network"):
        # Slow: like a weak 3G connection
        cdp = page.context.new_cdp_session(page)
        cdp.send("Network.enable")
        cdp.send("Network.emulateNetworkConditions", {"offline": False, "latency": 900, "downloadThroughput": 50_000, "uploadThroughput": 20_000})
        page.goto(f"{BASE}/trosak/novi", timeout=90_000)
        page.wait_for_load_state("networkidle", timeout=90_000)
        page.fill("input[name=name]", "Sporo")
        page.fill("input[name=amount]", "3,00")
        page.locator("label:has(input[name=categoryId])").first.click()
        page.get_by_role("button", name="Spremi").click()
        page.wait_for_timeout(600)
        busy = page.get_by_role("button", name=re.compile("Spremam|Spremanje|…")).count() > 0 or page.locator("button[disabled]").count() > 0
        r.check("on a slow connection, Spremi shows it is saving", busy)
        page.wait_for_timeout(15000)
        r.check("… and the Cost is saved once", sql("select count(*) from costs where name = 'Sporo'") == "1")
        cdp.send("Network.emulateNetworkConditions", {"offline": False, "latency": 0, "downloadThroughput": -1, "uploadThroughput": -1})

        # Offline
        page.goto(f"{BASE}/trosak/novi")
        settle(page)
        page.fill("input[name=name]", "Bez mreže")
        page.fill("input[name=amount]", "4,00")
        page.locator("label:has(input[name=categoryId])").first.click()
        page.context.set_offline(True)
        page.wait_for_timeout(500)
        notice = page.locator(".offline-notice").count() > 0 and page.locator(".offline-notice").is_visible()
        r.check("offline: the app says it is offline", notice)
        save = page.get_by_role("button", name="Spremi")
        try:
            save.click(timeout=5000)
        except Exception as e:
            page.screenshot(path=str(OUT / "edge-offline.png"))
            print("      offline click:", str(e).split("\n")[-3:])
        page.wait_for_timeout(2500)
        page.screenshot(path=str(OUT / "edge-offline.png"))
        msg = alert_text(page) or (page.locator(".offline-notice").inner_text() if page.locator(".offline-notice").count() else "")
        kept = page.locator("input[name=name]").count() and page.input_value("input[name=name]") == "Bez mreže"
        r.check("offline: Spremi keeps what was typed and says why it did not save", kept and bool(msg),
                f"url={page.url.replace(BASE, '')} form={'kept' if kept else 'gone'} message={msg or '(none)'} page={page.locator('body').inner_text()[:120]!r}")
        page.context.set_offline(False)
        page.wait_for_timeout(800)
        r.check("offline: nothing half-saved", sql("select count(*) from costs where name = 'Bez mreže'") == "0")
        watch.take()

        # A server error on save
        page.route(re.compile(".*"), lambda route: route.fulfill(status=500, body="boom") if route.request.method == "POST" and "next-action" in route.request.headers else route.continue_())
        page.goto(f"{BASE}/trosak/novi")
        settle(page)
        page.fill("input[name=name]", "Greška servera")
        page.fill("input[name=amount]", "6,00")
        page.locator("label:has(input[name=categoryId])").first.click()
        page.get_by_role("button", name="Spremi").click()
        page.wait_for_timeout(2500)
        page.unroute(re.compile(".*"))
        kept = (page.locator("input[name=name]").count() and page.input_value("input[name=name]") == "Greška servera"
                and page.input_value("input[name=amount]") == "6,00" and page.locator("input[name=categoryId]:checked").count() == 1)
        r.check("a server error on save: the form stays, with a message", kept and bool(alert_text(page)),
                f"url={page.url.replace(BASE, '')} form={'kept' if kept else 'gone'} message={alert_text(page) or '(none)'} page={page.locator('body').inner_text()[:120]!r}")
        page.screenshot(path=str(OUT / "edge-server-error.png"))
        watch.take()

    if want("session"):
        page.goto(f"{BASE}/trosak/novi")
        settle(page)
        page.fill("input[name=name]", "Istekla sesija")
        page.fill("input[name=amount]", "7,00")
        page.locator("label:has(input[name=categoryId])").first.click()
        page.context.clear_cookies()
        page.get_by_role("button", name="Spremi").click()
        page.wait_for_timeout(3000)
        page.screenshot(path=str(OUT / "edge-session.png"))
        print("      session page:", repr(page.locator("body").inner_text()[:200]), "alert:", alert_text(page))
        r.check("an expired session: nothing is saved", sql("select count(*) from costs where name = 'Istekla sesija'") == "0")
        r.check("… and the Student is sent to sign in (or told)", "/prijava" in page.url or bool(alert_text(page)), page.url.replace(BASE, ""))
        page, watch = new_page(b, "ana", width=390)

    if want("map"):
        p3, w3 = new_page(b, "ana", width=1440, height=900)
        p3.route(re.compile(r"tiles\.openfreemap\.org"), lambda route: route.abort())
        p3.goto(f"{BASE}/putovanje/{SEVILLA}?prikaz=plan")
        settle(p3, 2500)
        p3.get_by_role("button", name="Sve").first.click()
        text = p3.locator(".pane-main").inner_text()
        r.check("the map not loading: the plan list still works", "Real Alcázar" in text)
        p3.screenshot(path=str(OUT / "edge-no-map.png"))
        p3.goto(f"{BASE}/putovanja")
        settle(p3)
        p3.get_by_role("tab", name="Karta").first.click()
        p3.wait_for_timeout(3000)
        p3.screenshot(path=str(OUT / "edge-no-map-trips.png"))
        r.check("the map not loading: the Trips page still lists the Trips", p3.get_by_text("Lisabon").count() > 0)
        # The browser logs each request the test itself blocked; anything else is the app's.
        errs = [e for e in w3.take() if "openfreemap" not in e and "Failed to load resource: net::ERR_FAILED" not in e]
        r.check("the map not loading: its box says so", p3.locator("[data-map-failed]").count() > 0)
        r.check("the map not loading: no other errors", not errs, errs)
        p3.context.close()

reset_db()
raise SystemExit(1 if r.save() else 0)
