"use strict";
/* Offline shell: network-first pages, versioned static cache, music cached on demand. */
const CACHE = "biblioteca-offline-2026-12-23-27";
const MEDIA = "biblioteca-media-v1";
const FILES=[
  "storage.js?v=3",
  "index.html",
  "leitura.html",
  "obra/capa.jpg",
  "obra/o-lado-das-setas.epub",
  "assets/marca.svg",
  "assets/author.jpg",
  "assets/cormorant-garamond-latin-500-normal.woff2",
  "style.css?v=editorial-7",
  "shelf.js?v=editorial-10",
  "preferences.css",
  "fold.js",
  "preferences.js?v=leitor-5",
  "sound.js",
  "livro.css?v=editorial-7",
  "obra.js?v=edicao-ampliada-1",
  "app.js?v=leitor-10",
  "controls.js?v=leitor-8",
  "caderno.css?v=6",
  "caderno.js?v=backup-9",
  "editorial.css?v=10",
  "design.css?v=3",
  "refino.css?v=9",
  "atmosphere.js?v=5",
  "assets/andorinha.svg",
  "leitura.css?v=4",
  "leitura-design.css?v=2",
  "leitura-v2.css?v=3",
  "leitura.js?v=17",
  "assets/cloth.svg",
  "assets/estrada.svg",
  "assets/fio.svg",
  "assets/caveat-latin-500-normal.woff2",
  "assets/cormorant-garamond-latin-500-italic.woff2",
  "assets/manrope-latin-500-normal.woff2",
  "offline.js?v=2"
];
const scoped = (p) => new URL(p, self.registration.scope).href;

self.addEventListener("install", (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(FILES.map((p) => new Request(scoped(p), { cache: "reload" })));
      await self.skipWaiting();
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
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

function pageFor(pathname) {
  const base = new URL(self.registration.scope).pathname;
  if (pathname === base || pathname === base + "index.html") return "index.html";
  if (pathname === base + "leitura.html") return "leitura.html";
  return null;
}

async function networkFirstPage(request, page) {
  const cached = await caches.match(scoped(page), { cacheName: CACHE });
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    let response;
    try {
      response = await fetch(request, { signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
    if (response && response.ok) {
      const cache = await caches.open(CACHE);
      cache.put(scoped(page), response.clone()).catch(() => {});
      return response;
    }
    return cached || response;
  } catch {
    return cached || Response.error();
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request, { cacheName: CACHE });
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      const cache = await caches.open(CACHE);
      cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  } catch {
    return Response.error();
  }
}

async function mediaCacheFirst(request) {
  const cache = await caches.open(MEDIA);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response && response.ok) cache.put(request, response.clone()).catch(() => {});
    return response;
  } catch {
    return Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const req = event.request,
    url = new URL(req.url);
  if (req.method !== "GET" || req.headers.has("range") || !url.href.startsWith(self.registration.scope)) return;
  if (req.mode === "navigate") {
    const page = pageFor(url.pathname);
    if (!page) return;
    event.respondWith(networkFirstPage(req, page));
    return;
  }
  if (url.pathname.startsWith(new URL("assets/music/", self.registration.scope).pathname)) {
    event.respondWith(mediaCacheFirst(req));
    return;
  }
  if (!FILES.some((p) => scoped(p) === url.href)) return;
  event.respondWith(cacheFirst(req));
});
