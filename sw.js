/* Service worker: deja la app funcionar sin internet y más rápido.
   La versión sale de config.js: subí CONFIG.version cuando cambies assets. */
importScripts("config.js");

const CACHE = "pomodoro-gato-" + CONFIG.version;

// La música va aparte: se guarda a medida que suena y no se vuelve a bajar
// con cada versión nueva de la página.
const MUSIC_CACHE = "pomodoro-musica-" + CONFIG.audio.musicVersion;
const MUSIC = [].concat(...Object.values(CONFIG.audio.music)).map((u) => new URL(u, self.location).href);

const ASSETS = [
  "./",
  "index.html",
  "style.css",
  "jardin.css",
  "sprout.css",
  "config.js",
  "app.js",
  "ticker.js",
  "assets/fonts/boldpixels.woff2",
  "manifest.json",
  "icons/icon-192.png",
  "icons/icon-180.png",
  "icons/favicon.png",
  "assets/sprites/pomodoro.png",
  "icons/icon-512.png",
]
  .concat("alarma aviso boton boton-crema boton-crema-apretado boton-crema-apretado-noche boton-crema-noche cerrar cruz der engranaje izq noche nota seguir tareas tilde".split(" ").map((n) => "assets/jardin/" + n + ".png"))
  .concat("boton boton-ap boton-corto boton-corto-ap boton-estudio boton-estudio-ap boton-largo boton-largo-ap boton-noche boton-noche-ap campo campo-noche casilla llave-no llave-si panel panel-noche marco-estudio marco-estudio-noche marco-corto marco-corto-noche marco-largo marco-largo-noche ciclo-estudio ciclo-estudio-no ciclo-corto ciclo-corto-no ciclo-largo ciclo-largo-no".split(" ").map((n) => "assets/sprout/" + n + ".png"))
  .concat(Object.keys(CONFIG.sprites).map((k) => CONFIG.sprites[k].src))
  .concat(Object.values(CONFIG.audio.sfx));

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
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== MUSIC_CACHE).map((k) => caches.delete(k))))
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
  const buf = await cached.blob(); // blob: no carga todo el tema en memoria
  const m = /bytes=(\d+)-(\d*)/.exec(request.headers.get("range"));
  const start = m ? parseInt(m[1], 10) : 0;
  const end = m && m[2] ? parseInt(m[2], 10) : buf.size - 1;
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    statusText: "Partial Content",
    headers: {
      "Content-Type": cached.headers.get("Content-Type") || "audio/mpeg",
      "Content-Range": "bytes " + start + "-" + end + "/" + buf.size,
      "Content-Length": String(end - start + 1),
    },
  });
}

const saving = new Set();
function saveMusic(cache, url, event) {
  if (saving.has(url)) return;
  saving.add(url);
  const job = cache.add(url).catch(() => {}).then(() => saving.delete(url));
  try { event.waitUntil(job); } catch (e) { /* sigue igual mientras viva el worker */ }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  if (MUSIC.includes(request.url)) {
    event.respondWith((async () => {
      const cache = await caches.open(MUSIC_CACHE);
      const cached = await cache.match(request.url);
      if (!cached) {
        saveMusic(cache, request.url, event);
        return fetch(request);
      }
      return request.headers.has("range") ? rangeFromCache(request, cached) : cached;
    })());
    return;
  }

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
