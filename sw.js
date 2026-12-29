/* Service worker: deja la app funcionar sin internet y más rápido.
   La versión sale de config.js: subí CONFIG.version cuando cambies assets. */
importScripts("config.js");

const CACHE = "pomodoro-gato-" + CONFIG.version;

const ASSETS = [
  "./",
  "index.html",
  "style.css",
  "config.js",
  "app.js",
  "ticker.js",
  "assets/fonts/boldpixels.woff2",
  "manifest.json",
  "icons/icon-192.png",
  "icons/icon-512.png",
]
  .concat(Object.keys(CONFIG.sprites).map((k) => CONFIG.sprites[k].src))
  .concat([CONFIG.audio.alarm, CONFIG.audio.musicFocus, CONFIG.audio.musicRest].filter(Boolean));

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.all(ASSETS.map((url) => cache.add(new Request(url, { cache: "reload" })).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Tocar la notificación trae la app al frente.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true })
      .then((list) => (list.length ? list[0].focus() : self.clients.openWindow("./")))
  );
});

// Safari pide el audio por rangos (206); hay que responder igual desde la caché.
async function rangeFromCache(request, cached) {
  const buf = await cached.arrayBuffer();
  const m = /bytes=(\d+)-(\d*)/.exec(request.headers.get("range"));
  const start = m ? parseInt(m[1], 10) : 0;
  const end = m && m[2] ? parseInt(m[2], 10) : buf.byteLength - 1;
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    statusText: "Partial Content",
    headers: {
      "Content-Type": cached.headers.get("Content-Type") || "audio/mpeg",
      "Content-Range": "bytes " + start + "-" + end + "/" + buf.byteLength,
      "Content-Length": String(end - start + 1),
    },
  });
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(request.url, { ignoreSearch: true });

    if (request.headers.has("range")) {
      if (cached) return rangeFromCache(request, cached);
      return fetch(request);
    }

    // Primero lo guardado (rápido y offline), y se actualiza por detrás.
    const network = fetch(request)
      .then((res) => {
        if (res && res.status === 200) cache.put(request, res.clone());
        return res;
      })
      .catch(() => null);

    if (cached) { event.waitUntil(network); return cached; }
    return (await network) || new Response("Sin conexión", { status: 503 });
  })());
});
