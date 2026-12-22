"use strict";
const CACHE="biblioteca-offline-2026-12-22-8";
const FILES=["storage.js?v=2","index.html","leitura.html","obra/capa.jpg","obra/o-lado-das-setas.epub","assets/marca.svg","assets/cormorant-garamond-latin-500-normal.woff2","style.css?v=editorial-7","shelf.js?v=editorial-8","preferences.css","fold.js","preferences.js?v=leitor-3","sound.js","livro.css?v=editorial-7","obra.js?v=edicao-ampliada-1","app.js?v=leitor-3","controls.js?v=leitor-5","caderno.css?v=4","caderno.js?v=backup-5","editorial.css?v=8","atmosphere.js?v=5","assets/andorinha.svg","leitura.css?v=2","leitura.js?v=11","assets/cloth.svg","assets/estrada.svg","assets/fio.svg","assets/caveat-latin-500-normal.woff2","assets/cormorant-garamond-latin-500-italic.woff2","assets/manrope-latin-500-normal.woff2","offline.js"];
const scoped=p=>new URL(p,self.registration.scope).href;
self.addEventListener("install",event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(FILES.map(p=>new Request(scoped(p),{cache:"reload"})));
})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith("biblioteca-offline-")&&key!==CACHE)await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener("fetch",event=>{
  const req=event.request,url=new URL(req.url);
  if(req.method!=="GET"||req.headers.has("range")||!url.href.startsWith(self.registration.scope))return;
  if(req.mode==="navigate"){
    const base=new URL(self.registration.scope).pathname;
    if(![base,base+"index.html",base+"leitura.html"].includes(url.pathname))return;
    event.respondWith((async()=>{
      const page=url.pathname.endsWith("/leitura.html")?"leitura.html":"index.html";
      return (await caches.match(scoped(page),{cacheName:CACHE}))||fetch(req);
    })());return;
  }
  if(!FILES.some(p=>scoped(p)===url.href))return;
  event.respondWith((async()=>{
    const cached=await caches.match(req,{cacheName:CACHE});
    return cached||fetch(req);
  })());
});
