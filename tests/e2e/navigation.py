"""Where a Student ends up: after saving, cancelling, going back (the link
top left and the browser's back), starting from different places. Records
what happens (out/navigation.json) for the proposals in PROVJERA.md; it
asserts nothing, as the right answer is a decision."""

import json
import re

from lib import BASE, OUT, RENT, SEVILLA, browser, guard_local, new_page, reset_db, settle

guard_local()
reset_db()
seen = []


def where(page):
    tab = page.evaluate("() => [...document.querySelectorAll('[role=tab][aria-selected=true]')].map(t => t.innerText.trim()).join(', ')")
    dialog = page.evaluate("() => document.querySelector('[role=dialog]')?.getAttribute('aria-label') || ''")
    title = page.evaluate("() => [...document.querySelectorAll('h1')].filter(h => h.getBoundingClientRect().width > 0).map(h => h.innerText.trim()).join(' | ')")
    y = page.evaluate("() => Math.round((document.querySelector('.pane-main')?.scrollTop || 0) + scrollY)")
    return {"url": page.url.replace(BASE, ""), "title": title, "tab": tab, "dialog": dialog, "scroll": y}


def note(label, page, extra=None):
    row = {"case": label, **where(page), **(extra or {})}
    seen.append(row)
    print(f"{label}\n   → {row['url']} · {row['title']} · tab: {row['tab'] or '-'} · sheet: {row['dialog'] or '-'} · scroll {row['scroll']}" + (f" · {extra}" if extra else ""))


def back_link(page):
    page.locator(".topbar .back:visible, a.back:visible").first.click()
    page.wait_for_timeout(1200)
    settle(page)


def browser_back(page):
    page.go_back()
    page.wait_for_timeout(1200)
    settle(page)


def save_cost(page, name, amount="9,00", category=True):
    page.fill("input[name=name]", name)
    page.fill("input[name=amount]", amount)
    if category and not page.locator("input[name=categoryId]:checked").count():
        page.locator("label:has(input[name=categoryId])").first.click()
    page.get_by_role("button", name="Spremi").click()
    page.wait_for_timeout(2500)
    settle(page)


with browser() as b:
    for width in (390, 1440):
        dev = "mobitel" if width < 1024 else "laptop"
        page, watch = new_page(b, None, width=width, height=844 if width < 1024 else 900)
        if width < 1024:
            page.add_init_script("Object.defineProperty(navigator, 'standalone', { get: () => true })")
        page.goto(f"{BASE}/razvoj/prijava?kao=ana")
        page.wait_for_url(f"{BASE}/")

        # 1. Pregled → + → novi trošak → Spremi
        page.goto(BASE + "/")
        settle(page)
        page.locator(".add-cost:visible, a:has-text('Dodaj'):visible, button:has-text('Dodaj'):visible").first.click()
        page.wait_for_timeout(1200)
        settle(page)
        note(f"[{dev}] Pregled → + (Dodaj)", page)
        if "/trosak/novi" not in page.url:
            link = page.get_by_role("link", name=re.compile("trošak", re.I)).first
            if link.count():
                link.click()
                page.wait_for_timeout(1200)
                settle(page)
                note(f"[{dev}]   … → Trošak (iz izbornika +)", page)
        if "/trosak/novi" in page.url:
            save_cost(page, f"Iz pregleda {dev}")
            note(f"[{dev}] Pregled → novi trošak → Spremi", page)
            browser_back(page)
            note(f"[{dev}]   … pa tipka natrag preglednika", page)

        # 2. Troškovi → pomaknuto dolje → + → Spremi
        page.goto(BASE + "/troskovi")
        settle(page)
        page.evaluate("() => { const m = document.querySelector('.pane-list'); window.scrollTo(0, 400); if (m) m.scrollTop = 400; }")
        page.goto(BASE + "/trosak/novi")
        settle(page)
        save_cost(page, f"Iz troškova {dev}")
        note(f"[{dev}] Troškovi → novi trošak → Spremi", page)

        # 3. Putovanje (Troškovi) → + trošak putovanja → Spremi
        page.goto(f"{BASE}/putovanje/{SEVILLA}")
        settle(page)
        page.goto(f"{BASE}/trosak/novi?putovanje={SEVILLA}")
        settle(page)
        save_cost(page, f"Trošak putovanja {dev}")
        note(f"[{dev}] Putovanje → novi trošak putovanja → Spremi", page)

        # 4. Putovanje (Plan) → stavka → Uredi trošak / dodaj trošak iz stavke
        page.goto(f"{BASE}/putovanje/{SEVILLA}?prikaz=plan")
        settle(page)
        page.get_by_role("button", name=re.compile("^Real Alcázar")).first.click()
        page.wait_for_timeout(800)
        note(f"[{dev}] Plan → Real Alcázar (otvorena stavka)", page)
        btn = page.get_by_role("dialog").get_by_role("link", name=re.compile("trošak", re.I))
        if btn.count():
            btn.first.click()
            page.wait_for_timeout(1500)
            settle(page)
            note(f"[{dev}]   … → trošak iz stavke", page)
            if "/trosak/" in page.url:
                if "/uredi" in page.url or "novi" in page.url:
                    page.fill("input[name=amount]", "48,00")
                    page.get_by_role("button", name="Spremi").click()
                    page.wait_for_timeout(2500)
                    settle(page)
                    note(f"[{dev}]   … → Spremi", page)

        # 5. Putovanje (Plan) → Uredi putovanje → Spremi / Natrag
        page.goto(f"{BASE}/putovanje/{SEVILLA}?prikaz=plan")
        settle(page)
        page.get_by_role("link", name="Uredi").first.click()
        page.wait_for_timeout(1500)
        settle(page)
        note(f"[{dev}] Plan → Uredi putovanje", page)
        page.get_by_role("button", name="Spremi").first.click()
        page.wait_for_timeout(2500)
        settle(page)
        note(f"[{dev}]   … → Spremi (bez promjene)", page)
        page.goto(f"{BASE}/putovanje/{SEVILLA}?prikaz=plan")
        settle(page)
        page.get_by_role("link", name="Uredi").first.click()
        page.wait_for_timeout(1500)
        settle(page)
        back_link(page)
        note(f"[{dev}] Plan → Uredi putovanje → Natrag", page)

        # 6. Otvoreni trošak → Uredi → Spremi; pa natrag
        page.goto(f"{BASE}/troskovi")
        settle(page)
        page.goto(f"{BASE}/trosak/{RENT}")
        settle(page)
        page.get_by_role("link", name="Uredi").first.click()
        page.wait_for_timeout(1500)
        settle(page)
        note(f"[{dev}] Trošak → Uredi", page)
        page.fill("input[name=amount]", "455")
        page.get_by_role("button", name="Spremi").click()
        page.wait_for_timeout(2500)
        settle(page)
        note(f"[{dev}]   … → Spremi", page)
        browser_back(page)
        note(f"[{dev}]   … pa tipka natrag preglednika", page)

        # 7. Novi trošak → "+ nova" kategorija usred upisivanja
        page.goto(f"{BASE}/trosak/novi")
        settle(page)
        page.fill("input[name=name]", "Napola upisano")
        page.fill("input[name=amount]", "11,00")
        nova = page.get_by_role("link", name=re.compile(r"nova", re.I)).first
        if nova.count():
            nova.click()
            page.wait_for_timeout(1500)
            settle(page)
            note(f"[{dev}] Novi trošak (napola) → + nova kategorija", page)
            browser_back(page)
            kept = page.locator("input[name=name]").count() and page.input_value("input[name=name]")
            note(f"[{dev}]   … pa natrag", page, {"upisano": kept or "(prazno)"})

        # 8. Novo putovanje → Napravi → natrag
        page.goto(f"{BASE}/putovanja")
        settle(page)
        page.goto(f"{BASE}/putovanje/novo")
        settle(page)
        page.get_by_placeholder("npr. Madrid").fill(f"Navigacija {dev}")
        page.get_by_text("Datume određujem kasnije").click()
        page.get_by_role("button", name="Napravi putovanje").click()
        page.wait_for_url(re.compile(r"/putovanje/[0-9a-f-]{36}"), timeout=15000)
        settle(page)
        note(f"[{dev}] Novo putovanje → Napravi", page)
        page.keyboard.press("Escape")
        page.wait_for_timeout(500)
        back_link(page)
        note(f"[{dev}]   … → Natrag (gore lijevo)", page)

        # 9. Plan: odabran dan → dodaj stavku → kamo ide pogled
        page.goto(f"{BASE}/putovanje/{SEVILLA}?prikaz=plan")
        settle(page)
        page.get_by_role("button", name="ned 15. 11.").first.click()
        page.wait_for_timeout(300)
        page.locator(".add-cost:visible, button:has-text('Dodaj u plan'):visible").first.click()
        d = page.get_by_role("dialog", name="Nova stavka")
        d.wait_for()
        d.get_by_placeholder(re.compile("npr", re.I)).first.fill(f"Stavka {dev}")
        d.get_by_role("button", name="Dodaj u plan").click()
        page.wait_for_timeout(2000)
        chosen = page.evaluate("() => [...document.querySelectorAll('[class*=__chips] button[aria-pressed=true]')].map(b => b.innerText).join()")
        note(f"[{dev}] Plan (ned 15. 11.) → nova stavka → Dodaj", page, {"odabrani dan": chosen})

        # 10. Koš → Vrati
        page.goto(f"{BASE}/troskovi")
        settle(page)
        page.get_by_role("button", name=re.compile("^Udžbenik")).first.click()
        page.get_by_role("dialog").get_by_role("button", name=re.compile("koš", re.I)).click()
        page.wait_for_timeout(2000)
        settle(page)
        note(f"[{dev}] Troškovi → trošak → U koš", page, {"poruka": " ".join(page.locator("[role=status], [role=alert]").all_inner_texts())[:120]})
        page.context.close()
        reset_db()

(OUT / "navigation.json").write_text(json.dumps(seen, ensure_ascii=False, indent=1))
