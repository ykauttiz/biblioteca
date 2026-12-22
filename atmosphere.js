/* Decorative lighting, isolated from reader geometry and input. */
(() => {
  "use strict";
  const main = document.querySelector("main"), root = document.documentElement;
  if (!main) return;
  const stats = document.querySelector("#feature-stats");
  if (stats && typeof edition !== "undefined") stats.textContent = edition.chapters.length + " capítulos · " + edition.pages.length + " páginas";
  document.querySelector("#feature-read")?.addEventListener("click", () => document.querySelector("#volume")?.click());
  const media = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  let frame = 0, x = 0, y = 0;
  const enabled = () => media.matches && !document.hidden && root.dataset.motion !== "reduced" && root.dataset.quality !== "low" && main.classList.contains("ready") && !document.querySelector("dialog[open]");
  function reset() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    main.style.removeProperty("--light-x");
    main.style.removeProperty("--light-y");
    main.classList.remove("atmosphere-active");
  }
  main.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse" || !enabled()) return;
    x = e.clientX;
    y = e.clientY;
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0;
      if (!enabled()) return reset();
      const rect = main.getBoundingClientRect();
      if (!rect.width || !rect.height) return reset();
      main.style.setProperty("--light-x", Math.max(0,Math.min(100,(x-rect.left)/rect.width*100)).toFixed(1)+"%");
      main.style.setProperty("--light-y", Math.max(0,Math.min(100,(y-rect.top)/rect.height*100)).toFixed(1)+"%");
      main.classList.add("atmosphere-active");
    });
  }, {passive:true});
  main.addEventListener("pointerleave", reset);
  document.addEventListener("visibilitychange", reset);
  if (media.addEventListener) media.addEventListener("change", reset);
  else media.addListener?.(reset);
  new MutationObserver(reset).observe(root,{attributes:true,attributeFilter:["data-quality","data-motion"]});
  document.querySelectorAll("dialog").forEach(d => new MutationObserver(reset).observe(d,{attributes:true,attributeFilter:["open"]}));
})();
