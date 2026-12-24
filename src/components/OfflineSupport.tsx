"use client";

import { useEffect, useSyncExternalStore } from "react";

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

  if (online) return null;
  return (
    <p className="offline-notice" role="status">
      Bez interneta: vidiš zadnje učitano stanje. Promjene se ne mogu spremiti dok se ne spojiš.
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
