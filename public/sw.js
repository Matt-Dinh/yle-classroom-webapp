const CACHE_NAME = "yle-classroom-offline-v3";
const PRECACHE_URLS = ["/", "/manifest.webmanifest", "/miss-trang.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/p/")) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // Never cache redirected login responses or error pages
        const isCacheableStatic =
          url.pathname.startsWith("/_next/static/") ||
          url.pathname === "/" ||
          url.pathname === "/manifest.webmanifest" ||
          url.pathname === "/miss-trang.png";
        if (response.ok && !response.redirected && isCacheableStatic) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
