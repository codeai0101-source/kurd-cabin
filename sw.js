// ============================================================
// Kurd Cabin - Service Worker بۆ PWA (App Shell + Offline Fallback)
// ============================================================
const CACHE_NAME = "kurd-cabin-v26";

const APP_SHELL_URLS = [
  "/",
  "/index.html",
  "/offline.html",
  "/manifest.json",
  "/css/style.css",
  "/css/tripal-theme.css",
  "/js/translations.js",
  "/js/data.js",
  "/js/api.js",
  "/js/monitor.js",
  "/js/media-cdn.js",
  "/js/app.js",
  "/js/tripal-features.js",
  "/js/bot.js",
  "/js/pwa.js",
  "/icons/logo-1-mountain-river.svg",
  "/icons/kurdbot-avatar.jpg",
  "/icons/icon-192.png",
  "/icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.allSettled(
        APP_SHELL_URLS.map(async (url) => {
          try {
            const res = await fetch(url, { cache: "no-cache" });
            if (res && res.ok) await cache.put(url, res);
          } catch (_) {
            // Safe skip if one asset fails during precache
          }
        })
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // Never cache API calls or cross-origin dynamic endpoints
  if (url.pathname.startsWith("/api/")) return;
  if (url.origin !== self.location.origin) return;

  // Navigation requests: network-first, fallback to cached index.html, then offline.html
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put("/index.html", copy));
          }
          return res;
        })
        .catch(async () => {
          const cachedIndex = await caches.match("/index.html");
          if (cachedIndex) return cachedIndex;
          const cachedOffline = await caches.match("/offline.html");
          return cachedOffline || Response.error();
        })
    );
    return;
  }

  // Same-origin static assets: network-first with cache update and fallback
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
