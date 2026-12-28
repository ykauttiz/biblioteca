"use strict";
/* Offline shell: network-first pages, versioned static cache, music cached on demand. */
const CACHE = "biblioteca-offline-a6b7d24997d999dd";
const MEDIA = "biblioteca-media-v1";
const FILES=[
  "assets/andorinha.svg",
  "assets/author.jpg",
  "assets/caveat-latin-500-normal.woff2",
  "assets/cloth.svg",
  "assets/cormorant-garamond-latin-500-italic.woff2",
  "assets/cormorant-garamond-latin-500-normal.woff2",
  "assets/estrada.svg",
  "assets/fio.svg",
  "assets/manrope-latin-500-normal.woff2",
  "assets/marca.svg",
  "ensaio/canecas.png",
  "ensaio/capa.jpg",
  "ensaio/e-se-couber-mais.epub?v=rev2",
  "ensaio/fontes.css?v=1",
  "ensaio/fontes.html",
  "ensaio/fontes.js?v=2",
  "ensaio/hotel.png",
  "ensaio/index.html",
  "ensaio/luz.png",
  "ensaio/maos.png",
  "ensaio/memoria.png",
  "ensaio/obra.js?v=rev2",
  "ensaio/relato.png",
  "ensaio/sabado.png",
  "index.html",
  "leitura.html",
  "obra/capa.jpg",
  "obra/o-lado-das-setas.epub",
  "obra/obra.js",
  "src/css/acervo.css",
  "src/css/atlas.css",
  "src/css/caderno.css",
  "src/css/design.css",
  "src/css/edicao.css",
  "src/css/editorial.css",
  "src/css/leitura-design.css",
  "src/css/leitura-v2.css",
  "src/css/leitura.css",
  "src/css/livro.css",
  "src/css/motion.css",
  "src/css/preferences.css",
  "src/css/refino.css",
  "src/css/style.css",
  "src/js/acervo.js",
  "src/js/app.js",
  "src/js/atlas.js",
  "src/js/atmosphere.js",
  "src/js/caderno.js",
  "src/js/catalogo.js",
  "src/js/controls.js",
  "src/js/fold.js",
  "src/js/indice.js",
  "src/js/leitura.js",
  "src/js/offline.js",
  "src/js/preferences.js",
  "src/js/shelf.js",
  "src/js/sound.js",
  "src/js/storage.js"
];
const scoped = (p) => new URL(p, self.registration.scope).href;

const staticURLs = new Set(FILES.map(scoped));
const musicURLs = new Set(["manha", "tarde", "noite", "madrugada"].map(
  (track) => scoped("assets/music/" + track + ".mp3"),
));
const siteRoot = new URL(self.registration.scope).pathname;

self.addEventListener("install", (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(FILES.map((p) => new Request(scoped(p), { cache: "reload" })));
      // Existing tabs keep the previous shell until the reader accepts the update.
      // First installation activates automatically when there is no older worker.
    })(),
  ),
);

self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("biblioteca-offline-") && key !== CACHE) await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") event.waitUntil(self.skipWaiting());
});

function pageFor(pathname) {
  const base = siteRoot;
  if (pathname === base || pathname === base + "index.html") return "index.html";
  if (pathname === base + "ensaio/fontes.html") return "ensaio/fontes.html";
  if (pathname === base + "ensaio/" || pathname === base + "ensaio/index.html") return "ensaio/index.html";
  if (pathname === base + "leitura.html") return "leitura.html";
  return null;
}

async function networkFirstPage(request, page) {
  const cached = await caches.match(scoped(page), { cacheName: CACHE }).catch(() => null);
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    let response;
    try {
      response = await fetch(request, { signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
    // Never overwrite the installed shell with HTML referencing a future
    // release whose JS or CSS might not have finished downloading.
    if (response && response.ok) return response;
    return cached || response;
  } catch {
    return cached || Response.error();
  }
}

async function cacheFirst(request, cacheName) {
  const cached = await caches.match(request, { cacheName }).catch(() => null);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok && !response.redirected && response.type === "basic") {
    try {
      const cache = await caches.open(cacheName);
      await cache.put(request, response.clone());
    } catch {
      // A full device can still read or listen online.
    }
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const req = event.request,
    url = new URL(req.url);
  if (req.method !== "GET" || req.headers.has("range") || !url.href.startsWith(self.registration.scope)) return;
  if (req.mode === "navigate") {
    const page = pageFor(url.pathname);
    if (page) {
      event.respondWith(networkFirstPage(req, page));
      return;
    }
  }
  if (musicURLs.has(url.href)) {
    event.respondWith(cacheFirst(req, MEDIA));
    return;
  }
  // Direct links to the unversioned EPUB share the installed edition.
  if (!url.search && url.pathname.endsWith(".epub")) {
    const edition = FILES.find(p => scoped(p.split("?")[0]) === url.href);
    if (edition) {
      event.respondWith(cacheFirst(new Request(scoped(edition)), CACHE));
      return;
    }
  }
  if (!staticURLs.has(url.href)) return;
  event.respondWith(cacheFirst(req, CACHE));
});
