// Offline support. Network first, so a fresh tree or app update is always
// preferred; the cache is only a fallback when there is no connection.
// Only same-origin GET requests for the site's own files are handled. API
// calls (saving, suggestions, review) always go straight to the network.
// The family data stays encrypted in the cache, exactly as it is on the server.
const CACHE = "family-tree-v29";
const SHELL = [
  "./", "index.html", "manifest.webmanifest", "assets/app.css", "assets/boot.js", "assets/app.js", "assets/site-config.js", "assets/favicon.svg",
  "assets/vendor/d3.min.js", "assets/vendor/family-chart.js", "assets/vendor/family-chart.css",
  "assets/viewer/i18n.js", "assets/viewer/family-model.js", "assets/viewer/shell.js", "assets/viewer/device-memory.js", "assets/viewer/print.js", "assets/viewer/tree-view.js",
  "assets/viewer/card-format.js", "assets/viewer/editor-state.js", "assets/icons/icon-192.png",
  "assets/fonts/nunito-latin.woff2", "assets/fonts/nunito-latin-ext.woff2", "assets/fonts/ebgaramond-latin.woff2", "assets/fonts/ebgaramond-latin-ext.woff2",
  "assets/fonts/spacegrotesk-latin.woff2", "assets/fonts/spacegrotesk-latin-ext.woff2",
  "data/family.enc.json"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE)
    .then(cache => Promise.all(SHELL.map(path => cache.add(new Request(path, { cache: "reload" })).catch(() => undefined))))
    .then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key.startsWith("family-tree-") && key !== CACHE).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.includes("/api/")) return;
  event.respondWith(networkFirst(request));
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request, { cache: "no-store" });
    if (response.ok && response.type === "basic") await cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached = await cache.match(request, { ignoreSearch: true })
      ?? (request.mode === "navigate" ? await cache.match("index.html") ?? await cache.match("./") : undefined);
    if (cached) return cached;
    throw error;
  }
}
