"""Every screen at 360, 390, 768, 1024 and 1440 px, light and dark, as Ana
(phones as the app on the home screen). Saves each shot, one contact sheet a
screen, and checks each for sideways scrolling, cut-off text, content past
the screen's edge and console or network errors (out/screens.json)."""

import json
import sys
from PIL import Image

from lib import BASE, CHECK, OUT, RENT, SEVILLA, Results, Watch, browser, guard_local, new_page, settle

PAGES = {
    "pregled": "/", "troskovi": "/troskovi", "novi-trosak": "/trosak/novi", "trosak": f"/trosak/{RENT}",
    "uredi-trosak": f"/trosak/{RENT}/uredi", "putovanja": "/putovanja", "novo-putovanje": "/putovanje/novo",
    "putovanje": f"/putovanje/{SEVILLA}", "plan": f"/putovanje/{SEVILLA}?prikaz=plan", "uredi-putovanje": f"/putovanje/{SEVILLA}/uredi",
    "vise": "/vise", "kategorije": "/kategorije", "kos": "/kos", "postavke": "/postavke", "izvoz": "/izvoz", "admin": "/admin",
}
WIDTHS = [360, 390, 768, 1024, 1440]
HEIGHT = {360: 740, 390: 844, 768: 1024, 1024: 768, 1440: 900}



guard_local()
only = sys.argv[1:]
r = Results("screens")
shots = OUT / "screens"
shots.mkdir(parents=True, exist_ok=True)
report = {}
with browser() as b:
    for dark in (False, True):
        theme = "tamna" if dark else "svijetla"
        for width in WIDTHS:
            page, watch = new_page(b, None, width=width, height=HEIGHT[width], dark=dark)
            if width < 768:  # the app as installed on a phone's home screen: with the tab bar
                page.add_init_script("Object.defineProperty(navigator, 'standalone', { get: () => true })")
            page.goto(f"{BASE}/razvoj/prijava?kao=ana")
            page.wait_for_url(f"{BASE}/")
            for name, path in PAGES.items():
                if only and name not in only:
                    continue
                page.goto(BASE + path)
                settle(page, 900 if "plan" in name or name == "putovanja" else 500)
                file = shots / f"{name}-{width}-{theme}.png"
                page.screenshot(path=str(file), full_page=True)
                found = page.evaluate(CHECK)
                found["errors"] = watch.take()
                report[f"{name} {width} {theme}"] = found
                ok = found["sideways"] <= 0 and not found["cut"] and not found["past"] and not found["errors"]
                r.check(f"{name} {width}px {theme}", ok, json.dumps({k: v for k, v in found.items() if v}, ensure_ascii=False))
            page.context.close()

# One sheet a screen: the five widths side by side, light above dark.
for name in PAGES:
    if only and name not in only:
        continue
    rows = []
    for theme in ("svijetla", "tamna"):
        ims = [Image.open(shots / f"{name}-{w}-{theme}.png") for w in WIDTHS]
        scale = 900 / max(im.height for im in ims)
        ims = [im.resize((max(1, int(im.width * min(scale, 0.5))), max(1, int(im.height * min(scale, 0.5))))) for im in ims]
        rows.append(ims)
    w = max(sum(im.width for im in row) + 20 * len(row) for row in rows)
    h = sum(max(im.height for im in row) for row in rows) + 40
    sheet = Image.new("RGB", (w, h), "white")
    y = 0
    for row in rows:
        x = 0
        for im in row:
            sheet.paste(im, (x, y))
            x += im.width + 20
        y += max(im.height for im in row) + 40
    sheet.save(OUT / f"sheet-{name}.jpg", quality=70)

(OUT / "screens.json").write_text(json.dumps(report, ensure_ascii=False, indent=1))
print("known development notices:", Watch.known)
raise SystemExit(1 if r.save() else 0)
