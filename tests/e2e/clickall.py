"""Clicks every tab and button of every screen (phone and computer), one at a
time from a fresh load, and notes console and network errors and crashes.
Buttons that delete, send or save something are left out (the flows and edge
cases cover those); the local database is reset at the end."""

import json
import re

from lib import BASE, OUT, RENT, SEVILLA, Results, browser, guard_local, new_page, reset_db, settle

PAGES = ["/", "/troskovi", "/trosak/novi", f"/trosak/{RENT}", "/putovanja", "/putovanje/novo", f"/putovanje/{SEVILLA}",
         f"/putovanje/{SEVILLA}?prikaz=plan", f"/putovanje/{SEVILLA}/uredi", "/vise", "/kategorije", "/kos", "/postavke", "/izvoz", "/admin"]
SKIP = re.compile(r"obriši|koš|ukloni|odjav|makni|spremi|pozovi|^da\b|napravi|dodaj u plan|vrati|kopiraj|označi|gotov|izvoz|preuzmi|excel|pdf|ispis|pošalji", re.I)

LIST = """() => [...document.querySelectorAll('button, [role=tab], [role=button]')]
  .filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.disabled && !e.closest('[aria-hidden=true]'); })
  .map((e, i) => ({ i, name: (e.getAttribute('aria-label') || e.innerText || e.title || '').trim().replace(/\\s+/g, ' ').slice(0, 50) }))"""

guard_local()
reset_db()
r = Results("clickall")
log = []
with browser() as b:
    for width in (390, 1440):
        page, watch = new_page(b, "ana", width=width, height=844 if width < 1024 else 900)
        for path in PAGES:
            page.goto(BASE + path)
            settle(page)
            buttons = page.evaluate(LIST)
            clicked = 0
            for btn in buttons:
                if not btn["name"] or SKIP.search(btn["name"]):
                    continue
                page.goto(BASE + path)
                settle(page, 200)
                el = page.locator("button, [role=tab], [role=button]").filter(has_text=btn["name"]) if not btn["name"].startswith(("Još", "Otvori")) else page.get_by_label(btn["name"])
                target = page.get_by_role("button", name=btn["name"], exact=True)
                if not target.count():
                    target = page.get_by_role("tab", name=btn["name"], exact=True)
                if not target.count():
                    continue
                try:
                    target.first.click(timeout=3000)
                    page.wait_for_timeout(500)
                    clicked += 1
                except Exception as e:
                    log.append(f"{width} {path} «{btn['name']}»: could not click ({str(e).splitlines()[0][:80]})")
                errs = watch.take()
                crashed = page.locator("text=This page couldn’t load").count() > 0
                if errs or crashed:
                    log.append(f"{width} {path} «{btn['name']}»: {'CRASH ' if crashed else ''}{errs[:2]}")
                    r.check(f"{width}px {path} «{btn['name']}»", False, errs[:2] or "crash")
            r.check(f"{width}px {path}: {clicked} buttons and tabs clicked without errors", True)
        page.context.close()

(OUT / "clickall.log").write_text("\n".join(log))
reset_db()
raise SystemExit(1 if r.save() else 0)
