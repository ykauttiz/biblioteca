"use strict";
/* Offline shell: network-first pages, versioned static cache, music cached on demand. */
const CACHE = "biblioteca-offline-721c53b65c691fcc";
const MEDIA = "biblioteca-media-v1";
const FILES=[
  "acervo.css?v=1",
  "acervo.js?v=2",
  "app.js?v=livros4",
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
  "assets/selo.png",
  "atlas.css?v=1",
  "atlas.js?v=livros3",
  "atmosphere.js?v=5",
  "caderno.css?v=6",
  "caderno.js?v=livros4",
  "catalogo.js?v=1",
  "catalogo.js?v=3",
  "controls.js?v=leitor-9",
  "design.css?v=livros3",
  "edicao.css?v=1",
  "edicao.css?v=2",
  "editorial.css?v=livros3",
  "ensaio/canecas.png",
  "ensaio/capa.jpg",
  "ensaio/e-se-couber-mais.epub?v=rev2",
  "ensaio/fontes.css?v=1",
  "ensaio/fontes.html",
  "ensaio/fontes.js?v=1",
  "ensaio/hotel.png",
  "ensaio/index.html",
  "ensaio/luz.png",
  "ensaio/maos.png",
  "ensaio/memoria.png",
  "ensaio/obra.js?v=rev2",
  "ensaio/relato.png",
  "ensaio/sabado.png",
  "fold.js?v=2",
  "index.html",
  "leitura-design.css?v=2",
  "leitura-v2.css?v=5",
  "leitura.css?v=4",
  "leitura.html",
  "leitura.js?v=20",
  "livro.css?v=editorial-7",
  "motion.css?v=livros3",
  "obra.js?v=livros4",
  "obra/capa.jpg",
  "obra/o-lado-das-setas.epub",
  "offline.js?v=4",
  "preferences.css?v=5",
  "preferences.js?v=leitor-6",
  "refino.css?v=livros3",
  "shelf.js?v=livros3",
  "sound.js",
  "storage.js?v=6",
  "style.css?v=livros3"
];
const scoped = (p) => new URL(p, self.registration.scope).href;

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
  const base = new URL(self.registration.scope).pathname;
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
  if (response.ok) {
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
  if (url.pathname.startsWith(new URL("assets/music/", self.registration.scope).pathname)) {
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
  if (!FILES.some((p) => scoped(p) === url.href)) return;
  event.respondWith(cacheFirst(req, CACHE));
});
