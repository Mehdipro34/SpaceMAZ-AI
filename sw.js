// Cache the application shell and small local knowledge index for offline reopening.
const CACHE_NAME = "spacemaz-shell-v4";
const CORE_FILES = [
  "/",
  "/index.html",
  "/assets/js/app.js?v=20261128-fix1",
  "/brain/space_maz_model.js",
  "/brain/response_engine.js",
  "/manifest.json",
  "/offline.html",
  "/icons/app.svg",
  "/knowledge_base/core.json",
  "/knowledge_base/index.json",
  "/knowledge_base/shards/core/ru-000.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_FILES))
      .catch(() => caches.open(CACHE_NAME))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) {
    event.respondWith(fetch(request).catch(() => new Response(
      JSON.stringify({ ok: false, provider: "duckduckgo", query: "", results: [], took_ms: 0, error: { code: "OFFLINE", message: "Поиск требует подключения к интернету." } }),
      { status: 503, headers: { "Content-Type": "application/json; charset=utf-8" } }
    )));
    return;
  }
  if (url.pathname.endsWith(".js") || url.pathname.endsWith(".mjs")) {
    event.respondWith(
      fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      }).catch(async () => await caches.match(request) || new Response("Application script unavailable offline.", { status: 503 }))
    );
    return;
  }
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).then((response) => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put("/", copy));
        return response;
      }).catch(async () => (await caches.match("/") || await caches.match("/offline.html")))
    );
    return;
  }
  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request).then((response) => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
      }
      return response;
    }))
  );
});
