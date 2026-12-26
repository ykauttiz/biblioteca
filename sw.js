"use strict";
/* Offline shell: network-first pages, versioned static cache, music cached on demand. */
const CACHE = "biblioteca-offline-2026-12-26-volumes2";
const MEDIA = "biblioteca-media-v1";
const FILES=[
  "ensaio/index.html",
  "ensaio/livro.css?v=1",
  "ensaio/livro.js?v=1",
  "ensaio/capa.jpg",
  "ensaio/e-se-couber-mais.epub",
  "ensaio/fig0.jpg",
  "ensaio/fig1.jpg",
  "ensaio/fig2.jpg",
  "ensaio/fig3.jpg",
  "ensaio/fig4.jpg",
  "ensaio/fig5.jpg",
  "ensaio/fig6.jpg",
  "ensaio/fig7.jpg",

  "atlas.js?v=1", "atlas.css?v=1", "motion.css?v=2",
  "storage.js?v=4",
  "index.html",
  "leitura.html",
  "obra/capa.jpg",
  "obra/o-lado-das-setas.epub",
  "assets/marca.svg",
  "assets/selo.png",
  "assets/author.jpg",
  "assets/cormorant-garamond-latin-500-normal.woff2",
  "style.css?v=editorial-7",
  "shelf.js?v=viagem1",
  "preferences.css",
  "fold.js?v=2",
  "preferences.js?v=leitor-6",
  "sound.js",
  "livro.css?v=editorial-7",
  "obra.js?v=final-2",
  "app.js?v=volumes2",
  "controls.js?v=leitor-9",
  "caderno.css?v=6",
  "caderno.js?v=backup-10",
  "editorial.css?v=10",
  "design.css?v=3",
  "refino.css?v=9",
  "atmosphere.js?v=5",
  "assets/andorinha.svg",
  "leitura.css?v=4",
  "leitura-design.css?v=2",
  "leitura-v2.css?v=4",
  "leitura.js?v=18",
  "assets/cloth.svg",
  "assets/estrada.svg",
  "assets/fio.svg",
  "assets/caveat-latin-500-normal.woff2",
  "assets/cormorant-garamond-latin-500-italic.woff2",
  "assets/manrope-latin-500-normal.woff2",
  "offline.js?v=4"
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
  if (!FILES.some((p) => scoped(p) === url.href)) return;
  event.respondWith(cacheFirst(req, CACHE));
});
