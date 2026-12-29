// Lets the Gita open and read without internet.
// - Pages: fresh from the network when online; the saved copy when offline.
// - App files (/assets/, named by their content): kept once, used until a new version is out
//   (src/utils/offline.js then clears the old ones).
// - Verse data: the saved copy straight away, refreshed in the background.
// Audio is not kept (it is large and comes from another site).
const BASE = new URL(self.registration.scope).pathname; // "/gita/"
const APP_CACHE = "gita-app-v1";
const PAGE_CACHE = "gita-pages-v1";
const DATA_CACHE = "gita-data-v1"; // same name as src/utils/offline.js
const KEEP = [APP_CACHE, PAGE_CACHE, DATA_CACHE];

// On install, keep the start page and the files it needs
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const pages = await caches.open(PAGE_CACHE);
      const res = await fetch(BASE, { cache: "no-cache" });
      if (!res.ok) return;
      const html = await res.clone().text();
      await pages.put(BASE, res);
      const files = [...html.matchAll(/(?:src|href)="([^"]+\/assets\/[^"]+)"/g)].map((m) => m[1]);
      const app = await caches.open(APP_CACHE);
      await Promise.all(files.map((f) => app.add(f).catch(() => {})));
    })().then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (!KEEP.includes(key)) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || !url.pathname.startsWith(BASE)) return;
  if (url.pathname.startsWith(`${BASE}og/`)) return; // share pictures are for other sites

  if (req.mode === "navigate") {
    event.respondWith(
      (async () => {
        const pages = await caches.open(PAGE_CACHE);
        try {
          const res = await fetch(req);
          if (res.ok) pages.put(req, res.clone());
          return res;
        } catch {
          // offline: this page if it was opened before, else the start page (the app picks the verse)
          return (await pages.match(req, { ignoreSearch: true })) || (await pages.match(BASE)) || Response.error();
        }
      })(),
    );
    return;
  }

  if (url.pathname.startsWith(`${BASE}assets/`) || url.pathname.startsWith(`${BASE}fonts/`)) {
    event.respondWith(
      (async () => {
        const app = await caches.open(APP_CACHE);
        const hit = await app.match(req);
        if (hit) return hit;
        let res = await fetch(req);
        // the browser may remember that a file was missing (say, between two versions): ask again
        if (!res.ok) res = await fetch(req, { cache: "reload" });
        if (res.ok) app.put(req, res.clone());
        return res;
      })(),
    );
    return;
  }

  if (url.pathname.startsWith(`${BASE}data/`)) {
    event.respondWith(
      (async () => {
        const data = await caches.open(DATA_CACHE);
        const hit = await data.match(req, { ignoreSearch: true });
        const fresh = fetch(req)
          .then((res) => {
            if (res.ok) data.put(req, res.clone());
            return res;
          })
          .catch(() => null);
        if (hit) {
          event.waitUntil(fresh);
          return hit;
        }
        return (await fresh) || Response.error();
      })(),
    );
  }
});
