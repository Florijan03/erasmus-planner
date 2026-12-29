"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useSyncExternalStore } from "react";

// The app's own record of how the Student got to this screen, so going back
// (the link top left, or leaving a form after saving) steps back through the
// browser's history instead of piling new screens on top of it. Without this,
// swiping back on an iPhone would return to the form just saved.
const KEY = "povijest";

function read(): string[] {
  try {
    const list = JSON.parse(sessionStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function write(list: string[]) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(list.slice(-50)));
  } catch {}
}

let popped = false;
let replacing = 0; // when a form was sent or a screen replaced, if lately

// Listening from the start, and before Next.js (capture), which may draw the
// previous screen before its own popstate handler returns.
if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => (popped = true), { capture: true });
  // Every form here ends by replacing its screen (see the actions), so a
  // submit means the next screen takes this one's place in the history.
  document.addEventListener("submit", () => (replacing = Date.now()), { capture: true });
}

function Recorder() {
  const pathname = usePathname();
  const search = useSearchParams().toString();

  useEffect(() => {
    const url = search ? `${pathname}?${search}` : pathname;
    const list = read();
    if (list.at(-1) === url) return;
    if (popped) {
      const at = list.lastIndexOf(url);
      if (at >= 0) list.length = at + 1;
      else list.push(url);
    } else if ((Date.now() - replacing < 10_000 || pathOf(list.at(-1) ?? "") === pathname) && list.length) {
      // A form sent, or the same screen with another ?… (a tab chosen, an
      // item opened from a map then forgotten): one place in the history.
      list[list.length - 1] = url;
    } else {
      list.push(url);
    }
    popped = false;
    replacing = 0;
    write(list);
    window.dispatchEvent(new Event(KEY));
  }, [pathname, search]);

  return null;
}

export function NavHistory() {
  return (
    <Suspense>
      <Recorder />
    </Suspense>
  );
}

function pathOf(url: string) {
  return url.split("?")[0];
}

// A form's screen, never a place to come back to after saving.
function isForm(url: string) {
  const path = pathOf(url);
  return path === "/trosak/novi" || path === "/putovanje/novo" || path.endsWith("/uredi");
}

// Goes to `href`, the screen above: back through the history to where the
// Student last was on it, else in place of this screen. Going back always
// loads that screen again, since something on it may have changed. With
// `previous` any screen the Student came from will do (a form returns where
// it was opened), unless that was another form.
export function useLeave() {
  const router = useRouter();
  return (href: string, { previous: anyPrevious = false } = {}) => {
    const list = read();
    let at = -1;
    if (anyPrevious && list.length > 1 && !isForm(list[list.length - 2])) at = list.length - 2;
    else for (let i = list.length - 2; i >= 0 && at < 0; i--) if (pathOf(list[i]) === pathOf(href)) at = i;
    if (at >= 0) {
      window.addEventListener("popstate", () => setTimeout(() => router.refresh(), 0), { once: true });
      window.history.go(at - (list.length - 1));
    } else {
      replacing = Date.now();
      router.replace(href);
    }
  };
}

// After a form on another screen saved and came here with ?gotovo, steps
// back to this screen's earlier place in the history, so the form drops out
// of it (else going back would return to the form).
function Arrived() {
  const leave = useLeave();
  const pathname = usePathname();
  const done = useSearchParams().has("gotovo");
  useEffect(() => {
    if (done) leave(pathname);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per arrival
  }, [done, pathname]);
  return null;
}

export function ArrivedAfterSaving() {
  return (
    <Suspense>
      <Arrived />
    </Suspense>
  );
}

// The screen the Student came to this one from ("" if none, or a form). The
// record may not hold this screen yet while it is drawn.
function cameFrom(): string {
  const list = read();
  const here = window.location.pathname;
  const previous = list.length && pathOf(list[list.length - 1]) === here ? list.at(-2) : list.at(-1);
  return previous && !isForm(previous) && pathOf(previous) !== here ? previous : "";
}

function onRecord(change: () => void) {
  window.addEventListener(KEY, change);
  window.addEventListener("popstate", change);
  return () => {
    window.removeEventListener(KEY, change);
    window.removeEventListener("popstate", change);
  };
}

// The back link top left: back to the screen the Student came from, named
// after it (Moj plan, Putovanja… or simply Natrag), like an iPhone app; with
// nowhere to go back to in this app (a link opened straight away), to the
// screen above (`href`, named by `children`).
export function BackLink({
  href,
  className,
  icon,
  children,
  labels,
  fallback,
}: {
  href: string;
  className?: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  labels: Record<string, string>; // the tabs' screens by address
  fallback: string; // any other screen: "Natrag"
}) {
  const router = useRouter();
  const leave = useLeave();
  const came = useSyncExternalStore(onRecord, cameFrom, () => "") || null;
  return (
    <Link
      href={came ?? href}
      className={className}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        if (came) {
          window.addEventListener("popstate", () => setTimeout(() => router.refresh(), 0), { once: true });
          window.history.back();
        } else leave(href);
      }}
    >
      {icon}
      {came ? (labels[pathOf(came)] ?? fallback) : children}
    </Link>
  );
}
