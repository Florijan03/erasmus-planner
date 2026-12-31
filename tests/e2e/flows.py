"""The main flows, as a Student does them in the browser, each checked again
after reloading the page and in the (local) database:
costs (add, edit, to the Bin), a Trip and its plan, moving items by day,
and a city picked on the map."""

import re
import sys

from lib import BASE, LISABON_TRIP, RENT, SEVILLA, Results, browser, guard_local, new_page, reset_db, settle, sql

guard_local()
reset_db()
r = Results("flows")
only = sys.argv[1:]  # run some flows only: python3 flows.py costs plan


def open_days(page):
    """A short Trip lists its days right in ⋯; a longer one behind Premjesti."""
    more = page.get_by_role("menuitem", name=re.compile("Premjesti"))
    if more.count():
        more.click()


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

        # ⋯ → (Premjesti, on a longer Trip) → ned 15. 11.
        page.get_by_role("button", name="Još za „Museo de Bellas Artes”").click()
        open_days(page)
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
        open_days(page)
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
        # A click on the map beside the list opens it over the whole screen
        # under the top bar (as its hint says); there, "Granada" as the map of
        # Spain first opens (1440 × 900, from the tall map beside).
        page.mouse.click(box["x"] + 300, box["y"] + 200)
        page.wait_for_timeout(3000)
        page.mouse.click(653, 734)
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

    # 5. Coming back: notes after saving and binning, a new Category in the
    #    form, the same place in the list, the way back named after the screen
    if want("nav"):
        page, watch = new_page(b, "ana", width=390)
        def toast(want=""):
            # The note shows as the screen changes: read it once it is there.
            seen = ""
            for _ in range(50):  # up to 10 s: saving in development can take a few
                try:
                    seen = " ".join(t for t in page.locator("[role=status]").all_inner_texts() if t.strip())
                except Exception:
                    seen = ""
                if seen and (not want or want in seen):
                    return seen
                page.wait_for_timeout(200)
            return seen
        page.goto(f"{BASE}/troskovi")
        settle(page)
        # To the form as a Student goes (the +), not by loading its address: the
        # way back then stays within the app, as it does on the phone.
        page.locator(".add-cost:visible").first.click()
        page.wait_for_timeout(800)
        if "/trosak/novi" not in page.url:
            page.get_by_role("dialog").get_by_role("link", name=re.compile("Trošak", re.I)).first.click()
        page.wait_for_url(re.compile("/trosak/novi"))
        settle(page)
        page.fill("input[name=name]", "Bilješke s predavanja")
        page.fill("input[name=amount]", "8,00")
        page.locator("label:has(input[name=categoryId])").first.click()
        page.get_by_role("button", name="Spremi").click()
        note = toast("Spremljeno")
        r.check("after saving: a note says it is saved", "Spremljeno · Bilješke s predavanja" in note, note)

        page.wait_for_timeout(2500)
        settle(page)
        page.get_by_role("button", name=re.compile("^Bilješke s predavanja")).first.click()
        page.get_by_role("dialog").get_by_role("button", name=re.compile("koš", re.I)).click()
        note = toast("Košu")
        r.check("after binning: a note says it is in the Bin, with Vrati", "je u Košu" in note and page.get_by_role("button", name="Vrati").count() == 1, note)
        page.get_by_role("button", name="Vrati").click()
        page.wait_for_timeout(2500)
        settle(page)
        r.check("… Vrati brings it back", sql("select deleted_at is null from costs where name = 'Bilješke s predavanja'") == "t"
                and page.get_by_role("button", name=re.compile("^Bilješke s predavanja")).count() > 0)

        page.goto(f"{BASE}/trosak/novi")
        settle(page)
        page.fill("input[name=name]", "Karta za teretanu")
        page.fill("input[name=amount]", "29,90")
        page.get_by_role("button", name=re.compile("nova")).click()
        sheet = page.get_by_role("dialog", name="Nova kategorija")
        sheet.wait_for()
        sheet.get_by_placeholder("npr. Teretana").fill("Sport i đir")
        sheet.get_by_role("button", name="Napravi kategoriju").click()
        page.wait_for_timeout(2500)
        settle(page)
        chosen = page.locator("input[name=categoryId]:checked").evaluate("e => e.closest('label').innerText") if page.locator("input[name=categoryId]:checked").count() else ""
        r.check("+ nova: the new Category is made and chosen, what was typed stays",
                "Sport i đir" in chosen and page.input_value("input[name=name]") == "Karta za teretanu" and page.input_value("input[name=amount]") == "29,90",
                f"chosen={chosen!r} name={page.input_value('input[name=name]')!r}")
        page.get_by_role("button", name="Spremi").click()
        page.wait_for_timeout(2500)
        r.check("… and the Cost is saved in it", sql("select c.name from costs k join categories c on c.id = k.category_id where k.name = 'Karta za teretanu'") == "Sport i đir")

        sql(f"""insert into costs (stay_id, created_by, name, amount_cents, category_id, recurrence, month, sharing)
          select 'b5eed000-0000-4000-8000-000000000001', 'a5eed000-0000-4000-8000-000000000001', 'Kava ' || n, 200,
            (select id from categories where kind = 'built_in' and scope = 'stay' and name = 'Jelo vani'), 'one_off', '2026-10', 'personal'
          from generate_series(1, 25) n""")
        page.goto(f"{BASE}/troskovi")
        settle(page)
        row = page.get_by_role("button", name=re.compile("^Kava 20 ")).first
        row.scroll_into_view_if_needed()
        page.wait_for_timeout(400)
        before = page.evaluate("() => Math.round(scrollY)")
        row.click()
        page.get_by_role("dialog").get_by_role("link", name="Uredi").click()
        page.wait_for_timeout(1500)
        settle(page)
        page.fill("input[name=amount]", "2,50")
        page.get_by_role("button", name="Spremi").click()
        page.wait_for_timeout(3000)
        settle(page)
        after = page.evaluate("() => Math.round(scrollY)")
        r.check("after editing from far down the list, the list is where it was", abs(after - before) < 80, f"before {before}, after {after}")

        r.check("nav: no errors", not watch.errors, watch.take())
        page.context.close()
        page, watch = new_page(b, "ana", width=390)
        page.goto(f"{BASE}/trosak/{RENT}")
        settle(page, 900)
        page.get_by_role("link", name="Uredi").first.click()
        page.wait_for_timeout(1500)
        settle(page)
        back = page.locator(".topbar .back:visible").first.inner_text().strip()
        r.check("the way back is named after the screen it goes to", back == "Najam sobe", back)
        r.check("nav (way back): no errors", not watch.errors, watch.take())
        page.context.close()

reset_db()
raise SystemExit(1 if r.save() else 0)
