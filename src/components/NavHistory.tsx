"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";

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
    } else if (Date.now() - replacing < 10_000 && list.length) {
      list[list.length - 1] = url;
    } else {
      list.push(url);
    }
    popped = false;
    replacing = 0;
    write(list);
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

// Goes to `href`, the screen above: a step back in the history when that is
// where the Student came from, else in place of this screen. With `fresh` the
// screen is loaded again, after something on it changed. With `previous` any
// screen the Student came from will do (a form returns where it was opened),
// except another Cost's form.
export function useLeave() {
  const router = useRouter();
  return (href: string, { fresh = false, previous: anyPrevious = false } = {}) => {
    const list = read();
    const previous = list.at(-2);
    const goBack =
      !!previous && (anyPrevious ? !previous.startsWith("/trosak") : pathOf(previous) === pathOf(href));
    if (goBack) {
      if (fresh) window.addEventListener("popstate", () => setTimeout(() => router.refresh(), 0), { once: true });
      window.history.back();
    } else {
      replacing = Date.now();
      router.replace(href);
    }
  };
}

export function BackLink({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  const leave = useLeave();
  return (
    <Link
      href={href}
      className={className}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        leave(href);
      }}
    >
      {children}
    </Link>
  );
}
