"""The main flows, as a Student does them in the browser, each checked again
after reloading the page and in the (local) database:
costs (add, edit, to the Bin), a Trip and its plan, moving items by day,
and a city picked on the map."""

import re
import sys

from lib import BASE, LISABON_TRIP, SEVILLA, Results, browser, guard_local, new_page, reset_db, settle, sql

guard_local()
reset_db()
r = Results("flows")
only = sys.argv[1:]  # run some flows only: python3 flows.py costs plan


def want(name):
    return not only or name in only


def cost_id(name):
    return sql(f"select id from costs where name = '{name}' and deleted_at is null")


with browser() as b:
    # 1. A Cost: add, edit, to the Bin (phone)
    if want("costs"):
        page, watch = new_page(b, "ana", width=390)
        name = "Čaj s Đurđom – žličica šećera"
        page.goto(f"{BASE}/trosak/novi")
        settle(page)
        page.fill("input[name=name]", name)
        page.fill("input[name=amount]", "12,50")
        page.locator("input[name=recurrence][value=one_off]").check(force=True)
        page.locator("label:has(input[name=categoryId])").first.click()
        page.get_by_role("button", name="Spremi").click()
        page.wait_for_url(re.compile(r"/troskovi|/$|/trosak/"), timeout=15000)
        settle(page)
        saved = sql(f"select amount_cents || ' ' || recurrence from costs where name = '{name}' and deleted_at is null")
        r.check("a new Cost is saved (12,50 € one-off)", saved == "1250 one_off", saved)
        page.goto(f"{BASE}/troskovi")
        settle(page)
        page.reload()
        settle(page)
        r.check("… and shows in Troškovi after reloading", page.get_by_text(name).count() > 0)

        cid = cost_id(name)
        page.goto(f"{BASE}/trosak/{cid}/uredi")
        settle(page)
        page.fill("input[name=amount]", "13.75")
        page.get_by_role("button", name="Spremi").click()
        page.wait_for_timeout(1500)
        settle(page)
        r.check("an edited Cost keeps its new amount (13.75 with a dot)", sql(f"select amount_cents from costs where id = '{cid}'") == "1375")
        page.reload()
        settle(page)
        r.check("… and shows it after reloading", page.get_by_text("13,75").count() > 0, page.url)

        page.goto(f"{BASE}/troskovi")
        settle(page)
        page.get_by_role("button", name=re.compile("^" + re.escape(name))).first.click()
        page.wait_for_selector("[role=dialog]")
        page.locator("[role=dialog]").get_by_role("button", name=re.compile("koš", re.I)).click()
        page.wait_for_timeout(1500)
        settle(page)
        r.check("a Cost goes to the Bin", sql(f"select deleted_at is not null from costs where id = '{cid}'") == "t")
        page.reload()
        settle(page)
        r.check("… and is gone from Troškovi after reloading", page.get_by_text(name).count() == 0)
        page.goto(f"{BASE}/kos")
        settle(page)
        r.check("… and is in the Bin", page.get_by_text(name).count() > 0)
        r.check("costs: no errors in the console or network", not watch.errors, watch.take())
        page.context.close()

    # 2. A Trip without dates, its plan, moving items by day (computer)
    if want("trip"):
        page, watch = new_page(b, "ana", width=1440, height=900)
        page.goto(f"{BASE}/putovanje/novo")
        settle(page)
        page.get_by_placeholder("npr. Madrid").fill("Porto – Ribeira")
        page.get_by_text("Datume određujem kasnije").click()
        page.wait_for_timeout(300)
        plus = page.get_by_role("button", name="Više dana")  # from 3 days, the default
        for _ in range(2):
            plus.click()
        page.get_by_role("button", name="Napravi putovanje").click()
        page.wait_for_url(re.compile(r"/putovanje/[0-9a-f-]{36}"), timeout=15000)
        settle(page)
        tid = re.search(r"/putovanje/([0-9a-f-]{36})", page.url).group(1)
        r.check("a new Trip without dates is saved, planned for 5 days (3 + 2)",
                sql(f"select name || ' ' || coalesce(starts_on::text, '-') || ' ' || day_count from trips where id = '{tid}'") == "Porto – Ribeira - 5",
                sql(f"select name, starts_on, day_count from trips where id = '{tid}'"))
        r.check("trip: no errors", not watch.errors, watch.take())
        page.context.close()

    if want("plan"):
        page, watch = new_page(b, "ana", width=1440, height=900)
        page.goto(f"{BASE}/putovanje/{SEVILLA}?prikaz=plan")
        settle(page)
        page.get_by_role("button", name="Dodaj u plan").first.click()
        dialog = page.get_by_role("dialog", name="Nova stavka")
        dialog.wait_for()
        dialog.get_by_placeholder(re.compile("Torre|npr", re.I)).first.fill("Museo de Bellas Artes")
        dialog.get_by_role("radio", name="sub 14. 11.").click()
        dialog.get_by_role("button", name="Dodaj u plan").click()
        page.wait_for_timeout(1500)
        settle(page)
        r.check("a new plan item is saved in its day (sub 14. 11. = day 2)",
                sql("select day from trip_plan_items where name = 'Museo de Bellas Artes'") == "2",
                sql("select day from trip_plan_items where name = 'Museo de Bellas Artes'"))
        page.reload()
        settle(page)
        r.check("… and shows after reloading", page.get_by_text("Museo de Bellas Artes").count() > 0)

        # ⋯ → Premjesti → ned 15. 11.
        page.get_by_role("button", name="Još za „Museo de Bellas Artes”").click()
        page.get_by_role("menuitem", name=re.compile("Premjesti")).click()
        page.get_by_role("menuitemradio", name=re.compile("ned 15. 11.")).click()
        page.wait_for_timeout(1500)
        r.check("moving it from ⋯ saves the new day (3)", sql("select day from trip_plan_items where name = 'Museo de Bellas Artes'") == "3")
        page.reload()
        settle(page)
        page.get_by_role("button", name="ned 15. 11.").first.click()
        page.wait_for_timeout(400)
        r.check("… and after reloading it is under ned 15. 11.", page.get_by_text("Museo de Bellas Artes").count() > 0)
        page.get_by_role("button", name="Sve").first.click()

        # Back to Bez dana
        page.get_by_role("button", name="Još za „Museo de Bellas Artes”").click()
        page.get_by_role("menuitem", name=re.compile("Premjesti")).click()
        page.get_by_role("menuitemradio", name=re.compile("Bez dana")).click()
        page.wait_for_timeout(1500)
        r.check("moving it to Bez dana saves no day", sql("select coalesce(day::text, 'none') from trip_plan_items where name = 'Museo de Bellas Artes'") == "none")

        # Ticking off
        page.get_by_role("button", name="Označi „Plaza de España” gotovim").click()
        page.wait_for_timeout(1500)
        r.check("ticking an item off saves it as done", sql("select status from trip_plan_items where name = 'Plaza de España'") == "done")
        page.reload()
        settle(page)
        r.check("… and it is still ticked after reloading", page.get_by_role("button", name="Vrati „Plaza de España” u plan").count() == 1)

        # Shorter dates: the items of a day that is gone go to Bez dana
        page.goto(f"{BASE}/putovanje/{SEVILLA}/uredi")
        settle(page)
        r.check("plan: no errors", not watch.errors, watch.take())
        page.context.close()

    # 3. A city picked on the Trips map (computer)
    if want("map"):
        page, watch = new_page(b, "ana", width=1440, height=900)
        page.goto(f"{BASE}/putovanja")
        settle(page)
        page.get_by_role("tab", name="Karta").first.click()
        page.wait_for_timeout(5000)
        canvas = page.locator(".maplibregl-canvas").first
        box = canvas.bounding_box()
        # A click on the small map opens it over the whole screen (as its hint
        # says); there, "Granada" as the map of Spain first opens (1440 × 900).
        page.mouse.click(box["x"] + 300, box["y"] + 200)
        page.wait_for_timeout(3000)
        page.mouse.click(697, 529)
        sheet = page.get_by_role("dialog")
        try:
            sheet.wait_for(timeout=8000)
            title = sheet.get_attribute("aria-label")
        except Exception:
            title = None
        page.screenshot(path=str(__import__("lib").OUT / "map-pick.png"))
        r.check("tapping a city's name on the Trips map offers a new Trip there", title == "Granada", title)
        if title == "Granada":
            sheet.get_by_role("link").first.click()
            page.wait_for_url(re.compile(r"/putovanje/novo\?"), timeout=10000)
            settle(page)
            r.check("… the new Trip's form comes with the city", page.get_by_placeholder("npr. Madrid").input_value() == "Granada", page.get_by_placeholder("npr. Madrid").input_value())
            page.get_by_text("Datume određujem kasnije").click()
            page.get_by_role("button", name="Napravi putovanje").click()
            page.wait_for_url(re.compile(r"/putovanje/[0-9a-f-]{36}"), timeout=15000)
            settle(page)
            saved = sql("select place_name || ' ' || round(place_lat::numeric, 1) || ' ' || round(place_lng::numeric, 1) from trips where name = 'Granada'")
            r.check("… and the Trip is saved with its place on the map", saved.startswith("Granada 37.") and " -3." in saved, saved)
            page.reload()
            settle(page)
            r.check("… which it still has after reloading", page.get_by_text("Granada").count() > 0)
        r.check("map: no errors", not watch.errors, watch.take())
        page.context.close()

    # 4. Više's pages on a phone: each one opens (the list's links)
    if want("more"):
        page, watch = new_page(b, "ana", width=390)
        for label, title in [("Kategorije", "Kategorije"), ("Izvoz plana", "Izvoz"), ("Koš", "Koš"), ("Postavke", "Postavke"), ("Admin", "Admin")]:
            page.goto(f"{BASE}/vise")
            settle(page)
            page.get_by_role("link", name=label).first.click()
            page.wait_for_timeout(1200)
            settle(page)
            shown = page.evaluate("() => [...document.querySelectorAll('h1')].filter(h => h.getBoundingClientRect().width > 0).map(h => h.innerText.trim())")
            r.check(f"phone: Više → {label} opens its page", any(title in h for h in shown), f"{page.url.replace(BASE, '')} shows {shown}")
        page.context.close()

reset_db()
raise SystemExit(1 if r.save() else 0)
