"""Reconnaissance: every screen's buttons, links, fields and forms, as Ana,
on a phone and a computer. Writes out/inventory.json (the checklist's source)."""

import json
from lib import BASE, OUT, RENT, SEVILLA, browser, guard_local, new_page, settle

PAGES = [
    "/", "/troskovi", "/trosak/novi", f"/trosak/{RENT}", f"/trosak/{RENT}/uredi",
    "/putovanja", "/putovanje/novo", f"/putovanje/{SEVILLA}", f"/putovanje/{SEVILLA}?prikaz=plan", f"/putovanje/{SEVILLA}/uredi",
    "/vise", "/kategorije", "/kos", "/postavke", "/izvoz", "/admin",
]

JS = """() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden'; };
  const name = (e) => (e.getAttribute('aria-label') || e.innerText || e.value || e.getAttribute('placeholder') || e.getAttribute('name') || e.title || '').trim().replace(/\\s+/g, ' ').slice(0, 60);
  const pick = (sel) => [...document.querySelectorAll(sel)].filter(vis).map(e => ({ tag: e.tagName.toLowerCase(), name: name(e), href: e.getAttribute('href') || undefined, type: e.getAttribute('type') || undefined, role: e.getAttribute('role') || undefined }));
  return {
    title: document.querySelector('h1')?.innerText?.trim(),
    buttons: pick('button, [role=button], [role=tab], [role=radio], [role=switch]'),
    links: pick('a[href]'),
    fields: pick('input:not([type=hidden]), select, textarea'),
    forms: document.querySelectorAll('form').length,
    dialogs: document.querySelectorAll('[role=dialog]').length,
  };
}"""

guard_local()
inv = {}
with browser() as b:
    for width in (390, 1440):
        page, watch = new_page(b, "ana", width=width)
        for path in PAGES:
            page.goto(BASE + path)
            settle(page)
            data = page.evaluate(JS)
            data["url"] = page.url.replace(BASE, "")
            data["errors"] = watch.take()
            inv[f"{width} {path}"] = data
            print(width, path, "->", data["url"], data["title"], len(data["buttons"]), "buttons", len(data["links"]), "links", len(data["fields"]), "fields", data["errors"][:2])
        page.context.close()
OUT.mkdir(parents=True, exist_ok=True)
(OUT / "inventory.json").write_text(json.dumps(inv, ensure_ascii=False, indent=1))
