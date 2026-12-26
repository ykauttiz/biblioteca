// A prévia é isolada da posição de leitura. Só “Ler” confirma o salto.
(() => {
  "use strict";
  const byId = (id) => document.getElementById(id);
  const atlas = byId("atlas"),
    stops = byId("stops"),
    range = byId("route");
  const preview = byId("glimpse"),
    landscape = byId("landscape");
  let chapters = edition.chapters,
    count = edition.pages.length;
  let origin = 1,
    chapter = -1,
    frame = 0;
  const locate = (page) => chapters.reduce((prev, [first], i) => (first <= page ? i : prev), 0);
  const fragment = document.createElement("template");
  const remaining = [];
  function minutes(page, end) {
    if (!remaining[page]) {
      let words = 0;
      for (let n = end; n >= page; n--) {
        fragment.innerHTML = edition.pages[n - 1][1];
        words +=
          Array.from(fragment.content.children, (node) => node.textContent)
            .join(" ")
            .match(/[\p{L}\p{N}]+/gu)?.length || 0;
        remaining[n] = Math.ceil(words / 200);
      }
    }
    return remaining[page];
  }
  function loadRoute() {
    chapters = edition.chapters;
    count = edition.pages.length;
    chapter = -1;
    remaining.length = 0;
    stops.replaceChildren(...chapters.map(([, title], i) => new Option(title, i)));
    range.max = count;
  }
  loadRoute();
  document.addEventListener("biblioteca-book", loadRoute);
  function render() {
    frame = 0;
    const page = range.valueAsNumber;
    const i = locate(page),
      end = (chapters[i + 1]?.[0] ?? count + 1) - 1;
    stops.selectedIndex = i;
    byId("route-span").textContent = "Pág. " + page + " de " + count;
    byId("route-time").textContent = "≈ " + minutes(page, end) + " min até o fim do capítulo";
    range.setAttribute("aria-valuetext", "Página " + page + ", " + chapters[i][1]);
    const u = (page - 1) / Math.max(1, count - 1);
    landscape.style.setProperty("--travel", 8 + u * 84 + "%");
    landscape.style.setProperty("--sunset", u * 65 + "%");
    preview.innerHTML = edition.pages[page - 1][1];
    preview.scrollTop = 0;
    byId("earlier").disabled = page === 1;
    byId("later").disabled = page === count;
    byId("go").textContent = "Ler página " + page + " →";
  }
  function seek(n) {
    cancelAnimationFrame(frame);
    range.value = n;
    render();
  }
  function openMap() {
    if (!reader.open || atlas.open || closing || motion || opening || pointer) return;
    origin = Math.min(count, Math.max(1, focusPage));
    seek(origin);
    byId("stay").textContent =
      position === 0 || position === last ? "Voltar" : "Voltar à pág. " + origin;
    atlas.showModal();
    atlas.scrollTop = 0;
    sound("click");
  }
  byId("atlas-open").onclick = openMap;
  reader.addEventListener("keydown", (e) => {
    if (!e.repeat && !e.altKey && !e.metaKey && !e.ctrlKey && e.key.toLowerCase() === "v") openMap();
  });
  range.oninput = () => {
    if (!frame) frame = requestAnimationFrame(render);
  };
  stops.onchange = () => seek(chapters[stops.selectedIndex][0]);
  byId("earlier").onclick = () => seek(range.valueAsNumber - 1);
  byId("later").onclick = () => seek(range.valueAsNumber + 1);
  byId("atlas-close").onclick = () => atlas.close();
  byId("stay").onclick = () => {
    atlas.close();
    if (menu.open) menu.close();
  };
  byId("go").onclick = () => {
    byId("stay").click();
    if (range.valueAsNumber !== origin || position === 0 || position === last)
      jumpTo(range.valueAsNumber);
  };
  atlas.onclose = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };
  reader.addEventListener("close", () => {
    if (atlas.open) atlas.close();
    chapter = -1;
  });
  // Um breve reflexo no fundo assinala a travessia entre capítulos.
  const light = byId("chapter-light");
  document.addEventListener("biblioteca-position", () => {
    if (!reader.open || !position || position === last) return;
    const next = locate(focusPage);
    if (next === chapter) return;
    chapter = next;
    light.getAnimations().forEach((a) => a.cancel());
    if (reducedMotion() || document.documentElement.dataset.quality === "low" || !light.animate) return;
    light.style.background =
      "radial-gradient(ellipse at 50% 95%, hsl(" +
      [32, 21, 216, 244, 36, 165, 24][next % 7] +
      " 72% 58% / .34),transparent 70%)";
    light.animate([{ opacity: 0 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], {
      duration: 1650,
      easing: "ease-out",
    });
  });
})();
