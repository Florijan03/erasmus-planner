// Erasmus planer service worker: lets the app open without internet, showing
// the last loaded version of each screen.
//
// - Screens (page navigations): network first; a good response is kept, and
//   with no network the kept copy is shown, else /offline.html.
// - The app's own built files (/_next/static, never changing): cache first.
// - Never kept: sign-in callbacks, the Excel download, redirects (so a sign-in
//   page is never stored as someone's plan) and anything that isn't a GET.
// - Signing out deletes the kept screens (the app posts { type: "clear" }).

const VERSION = "v1";
const PAGES = `pages-${VERSION}`;
const STATIC = `static-${VERSION}`;
const OFFLINE = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(STATIC).then((cache) => cache.add(OFFLINE)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== PAGES && k !== STATIC).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "clear") event.waitUntil(caches.delete(PAGES));
});

const NEVER = ["/auth/", "/izvoz/excel", "/predlozak/"];

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (NEVER.some((path) => url.pathname.startsWith(path))) return;

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((response) => {
            if (response.ok) caches.open(STATIC).then((cache) => cache.put(request, response.clone()));
            return response;
          }),
      ),
    );
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && !response.redirected && response.type === "basic") {
            const copy = response.clone();
            caches.open(PAGES).then((cache) => cache.put(url.pathname + url.search, copy));
          }
          return response;
        })
        .catch(async () => (await caches.match(url.pathname + url.search)) || (await caches.match(OFFLINE))),
    );
  }
});
