"""Shared pieces of the browser tests (Playwright, Python), run over `next dev`
against the LOCAL Supabase only.

Every run first checks that each Supabase URL and database connection is on
this computer (scripts/check-local-env.mjs) and that the dev server signs in
the made-up Students of supabase/seed.sql, which only the local database has.
"""

import json
import os
import subprocess
import sys
import time
import urllib.request
from contextlib import contextmanager
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
BASE = os.environ.get("E2E_BASE", "http://localhost:3000")
OUT = ROOT / "tests" / "e2e" / "out"
DB_CONTAINER = "supabase_db_erasmus_planner"
os.environ["PATH"] = f"{Path.home()}/.orbstack/bin:{os.environ['PATH']}"

# The made-up data of supabase/seed.sql.
SEVILLA = "d5eed000-0000-4000-8000-000000000001"
LISABON_TRIP = "d5eed000-0000-4000-8000-000000000002"
RENT = "c5eed000-0000-4000-8000-000000000001"
IVA_RENT = "c5eed000-0000-4000-8000-000000000005"


def guard_local():
    """Stop unless everything the app and the tests touch is local."""
    subprocess.run(["node", "scripts/check-local-env.mjs", "--dev"], cwd=ROOT, check=True)
    if not BASE.startswith(("http://localhost", "http://127.0.0.1")):
        sys.exit(f"Not a local app: {BASE}")
    req = urllib.request.Request(f"{BASE}/razvoj/prijava?kao=iva", method="GET")
    opener = urllib.request.build_opener(NoRedirect)
    try:
        status = opener.open(req).status
    except urllib.error.HTTPError as e:
        status = e.code
    if status != 307:
        sys.exit(f"The dev server does not sign in the local test Students ({status}): is it `next dev` on the local Supabase?")


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def reset_db():
    """Back to supabase/seed.sql (local database only: no --remote)."""
    subprocess.run(["npx", "supabase", "db", "reset"], cwd=ROOT, check=True, capture_output=True)
    # The API comes back a moment after the database.
    for _ in range(60):
        try:
            urllib.request.urlopen("http://127.0.0.1:54321/rest/v1/", timeout=2)
            break
        except urllib.error.HTTPError:
            break
        except Exception:
            time.sleep(1)


def sql(query: str) -> str:
    """A query on the local database, as postgres (for checking what was saved)."""
    out = subprocess.run(
        ["docker", "exec", "-i", DB_CONTAINER, "psql", "-U", "postgres", "-d", "postgres", "-At", "-q", "-v", "ON_ERROR_STOP=1"],
        input=query, capture_output=True, text=True, check=True,
    )
    return out.stdout.strip()


class Watch:
    """Console errors, failed requests and 5xx answers seen by a page."""

    IGNORE = ("Download the React DevTools", "[HMR]", "[Fast Refresh]")
    # Reported once in PROVJERA.md (a development-only notice on every screen).
    KNOWN = ("encountered the unstable value `Date.now()` while prerendering",)
    known = 0

    def __init__(self, page):
        self.errors = []
        page.on("console", self._console)
        page.on("pageerror", lambda e: self.errors.append(f"pageerror: {str(e)[:300]}"))
        page.on("requestfailed", lambda r: self._failed(r))
        page.on("response", lambda r: r.status >= 400 and r.status != 401 and self.errors.append(f"{r.status} {r.request.method} {r.url[:160]}"))

    def _console(self, m):
        if m.type != "error" or any(i in m.text for i in self.IGNORE):
            return
        # The browser asks for /favicon.ico by itself; the app's icon is /icon (see PROVJERA.md).
        if "Failed to load resource" in m.text and (m.location or {}).get("url", "").endswith("/favicon.ico"):
            return
        if any(k in m.text for k in self.KNOWN):
            Watch.known += 1
            return
        where = (m.location or {}).get("url", "")
        self.errors.append(f"console: {m.text[:300]}" + (f" ({where[:160]})" if "Failed to load resource" in m.text and where else ""))

    def _failed(self, r):
        failure = r.failure or ""
        # Navigations cancel what the last page was loading; that is no error.
        if "ERR_ABORTED" in failure or "NS_BINDING_ABORTED" in failure:
            return
        self.errors.append(f"requestfailed: {r.method} {r.url[:160]} {failure}")

    def take(self):
        out, self.errors = self.errors, []
        return out


@contextmanager
def browser(headless=True):
    with sync_playwright() as p:
        # Headless Chrome has no GPU: maps (WebGL) are drawn in software.
        b = p.chromium.launch(channel="chrome", headless=headless, args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        try:
            yield b
        finally:
            b.close()


def new_page(b, who="ana", width=390, height=844, dark=False, mobile=None):
    """A page signed in as one of the made-up Students."""
    mobile = width < 1024 if mobile is None else mobile
    ctx = b.new_context(
        viewport={"width": width, "height": height},
        device_scale_factor=2 if mobile else 1,
        is_mobile=mobile,
        has_touch=mobile,
        color_scheme="dark" if dark else "light",
        locale="hr-HR",
        timezone_id="Europe/Madrid",
    )
    page = ctx.new_page()
    watch = Watch(page)
    if who:
        page.goto(f"{BASE}/razvoj/prijava?kao={who}")
        page.wait_for_url(f"{BASE}/")
    return page, watch


def settle(page, ms=400):
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(ms)
    # Next.js's development overlay (the Date.now() notice) is no part of the app.
    page.evaluate("() => document.querySelectorAll('nextjs-portal').forEach(e => e.remove())")


# Layout checks of a screen: sideways scrolling, text cut by its box, text past the screen's edge.
CHECK = """() => {
  const vw = document.documentElement.clientWidth;
  const out = { sideways: document.documentElement.scrollWidth - vw, cut: [], past: [] };
  const seen = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.opacity !== '0'; };
  const label = (e) => (e.innerText || e.getAttribute('aria-label') || e.tagName).trim().replace(/\\s+/g, ' ').slice(0, 50);
  for (const e of document.querySelectorAll('body *')) {
    if (!seen(e) || e.closest('.maplibregl-map, [aria-hidden=true], .sr-only')) continue;
    const s = getComputedStyle(e);
    const leaf = e.children.length === 0 && e.innerText && e.innerText.trim();
    // Text cut by its own box (not an ellipsis meant as such, nor a scroller).
    if (leaf && (s.overflowX === 'hidden' || s.overflowX === 'clip') && e.scrollWidth > e.clientWidth + 1 && s.textOverflow !== 'ellipsis') out.cut.push(label(e));
    const r = e.getBoundingClientRect();
    const scrolls = (x) => { for (let p = x.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') return true; } return false; };
    if (leaf && (r.right > vw + 1 || r.left < -1) && s.position !== 'fixed' && !scrolls(e)) out.past.push(label(e) + ` (${Math.round(r.left)}–${Math.round(r.right)})`);
  }
  out.cut = [...new Set(out.cut)].slice(0, 8); out.past = [...new Set(out.past)].slice(0, 8);
  return out;
}"""


class Results:
    def __init__(self, name):
        self.name = name
        self.rows = []

    def check(self, label, passed, info=""):
        self.rows.append({"label": label, "passed": bool(passed), "info": str(info)[:600]})
        print(f"{'PASS' if passed else 'FAIL'}  {label}" + (f"  — {str(info)[:300]}" if info and not passed else ""))
        return passed

    def save(self):
        OUT.mkdir(parents=True, exist_ok=True)
        (OUT / f"{self.name}.json").write_text(json.dumps(self.rows, ensure_ascii=False, indent=1))
        failed = sum(not r["passed"] for r in self.rows)
        print(f"\n{self.name}: {len(self.rows) - failed} passed, {failed} failed")
        return failed
