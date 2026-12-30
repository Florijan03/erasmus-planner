"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { dictionary } from "@/i18n/dictionary";
import { isLanguage } from "@/plan";

// Registers the service worker (public/sw.js) that keeps the last loaded
// screens for opening the app without internet, and says so when offline.
export function OfflineSupport() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // Without it the app still works online; nothing to tell the Student.
    });
  }, []);

  // Without internet a form is not sent at all (it would fail and the screen
  // with what was typed would be lost): it stays as it is, and says so.
  const [stopped, setStopped] = useState(false);
  useEffect(() => {
    const onSubmit = (e: SubmitEvent) => {
      if (navigator.onLine) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      setStopped(true);
    };
    document.addEventListener("submit", onSubmit, { capture: true });
    return () => document.removeEventListener("submit", onSubmit, { capture: true });
  }, []);
  // Back online, the next time offline starts with the plain notice.
  const [wasOnline, setWasOnline] = useState(online);
  if (online !== wasOnline) {
    setWasOnline(online);
    if (online) setStopped(false);
  }

  if (online) return null;
  // Only shown in the browser; the screen sets <html lang> to the Student's language.
  const lang = document.documentElement.lang;
  const t = dictionary(isLanguage(lang) ? lang : "hr");
  return (
    <p className="offline-notice" role={stopped ? "alert" : "status"}>
      {stopped ? t.offlineNotSaved : t.offline}
    </p>
  );
}

function subscribe(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

// Signing out removes the kept screens, so nobody else sees the plan offline.
export function forgetOfflineCopies() {
  navigator.serviceWorker?.controller?.postMessage({ type: "clear" });
  if ("caches" in window) caches.delete("pages-v1").catch(() => {});
}
