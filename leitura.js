(() => {
  "use strict";
  const root = document.documentElement;
  const bar = document.querySelector(".reading-bar");
  const progress = document.querySelector("#reading-progress");
  const resume = document.querySelector("#reading-resume");
  const theme = document.querySelector("#reading-theme");
  const tools = document.querySelector(".reading-tools");
  const front = document.querySelector(".front");
  const sections = [...document.querySelectorAll("#plain-reader section")];
  if (!bar || !progress || !resume || !theme || !sections.length) return;
  const storage = window.BibliotecaStorage;
  const key = storage.keys.continuous;
  const bookmarkKey = storage.keys.bookmark;
  const editionId = "setas-ampliada-2026-12";
  const totalPages = 108;
  /* Onde cada capítulo começa no livro impresso, para ligar a fita aos dois modos. */
  const chapterStarts = [1, 9, 19, 27, 33, 41, 47, 55, 63, 73, 79, 91, 95, 105, totalPages];
  const themes = ["dark", "paper", "night"];
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const icon = (d) =>
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    d +
    '"/></svg>';
  let saved;
  try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
  const state = {
    theme: themes.includes(saved?.theme) ? saved.theme : "dark",
    size: Number.isFinite(saved?.size) ? clamp(saved.size, 17, 30) : 21,
    chapter: sections.some((s) => s.id === saved?.chapter) ? saved.chapter : "",
    offset: Number.isFinite(saved?.offset) ? clamp(saved.offset, 0, 1) : 0,
    paragraph: Number.isInteger(saved?.paragraph) && saved.paragraph >= 0 ? saved.paragraph : null,
  };
  const paragraphs = sections.map((s) => [...s.querySelectorAll("p")]);
  sections.forEach((section, i) => {
    const prev = sections[i - 1], next = sections[i + 1];
    const start = chapterStarts[i], end = chapterStarts[i + 1] - 1;
    const words = paragraphs[i].reduce((sum, p) => sum + p.textContent.trim().split(/\s+/).filter(Boolean).length, 0);
    const kicker = document.createElement("div");
    kicker.className = "chapter-kicker";
    kicker.innerHTML =
      '<span class="chapter-num">' +
      String(i + 1).padStart(2, "0") +
      '</span><span class="chapter-rule"></span><span>Capítulo ' +
      (i + 1) +
      " de " +
      sections.length +
      " · " +
      Math.max(1, Math.round(words / 200)) +
      " min · páginas " +
      start +
      "–" +
      end +
      "</span>";
    section.prepend(kicker);
    if (prev || next) {
      const nav = document.createElement("nav");
      nav.className = "chapter-nav";
      nav.setAttribute("aria-label", "Navegar entre capítulos");
      if (prev) {
        const a = document.createElement("a");
        a.className = "prev";
        a.href = "#" + prev.id;
        a.innerHTML = "<small>Capítulo anterior</small><span>" + (prev.querySelector("h2")?.textContent || "") + "</span>";
        nav.append(a);
      }
      if (next) {
        const a = document.createElement("a");
        a.className = "next";
        a.href = "#" + next.id;
        a.innerHTML = "<small>Próximo capítulo</small><span>" + (next.querySelector("h2")?.textContent || "") + "</span>";
        nav.append(a);
      }
      section.append(nav);
    }
  });
  const indicator = document.createElement("span");
  indicator.setAttribute("role", "status");
  indicator.className = "reading-status";
  indicator.textContent = "Salvamento local automático";
  bar.append(indicator);

  /* Fita: o mesmo marcador do livro, agora também na leitura em texto. */
  const markButton = document.createElement("button");
  markButton.type = "button";
  markButton.id = "reading-bookmark";
  markButton.className = "reading-bookmark";
  markButton.innerHTML = icon("M6 3h12v18l-6-4-6 4z") + "<span>Marcar página</span>";
  if (tools) tools.prepend(markButton);
  const fita = document.createElement("div");
  fita.id = "reading-fita";
  fita.className = "reading-fita";
  fita.hidden = true;
  const frontCopy = front?.querySelector("div");
  if (frontCopy) frontCopy.append(fita);
  const toTop = document.createElement("button");
  toTop.type = "button";
  toTop.id = "reading-top";
  toTop.className = "reading-top";
  toTop.setAttribute("aria-label", "Voltar ao topo");
  toTop.innerHTML = icon("M12 19V5m0 0-6 6m6-6 6 6");
  toTop.hidden = true;
  document.body.append(toTop);
  toTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  });
  function readBookmark() {
    try {
      const n = Number(localStorage.getItem(bookmarkKey));
      return Number.isInteger(n) && n >= 1 && n <= totalPages ? n : 0;
    } catch { return 0; }
  }
  function currentPage() {
    const i = sections.findIndex((s) => s.id === state.chapter);
    if (i < 0) return 1;
    const list = paragraphs[i];
    const at = Number.isInteger(state.paragraph) ? state.paragraph : 0;
    const inside = clamp((at + state.offset) / Math.max(1, list.length), 0, 1);
    const start = chapterStarts[i], end = chapterStarts[i + 1] - 1;
    return clamp(Math.round(start + inside * (end - start)), start, end);
  }
  function chapterOfPage(page) {
    for (let i = 0; i < sections.length; i++)
      if (page >= chapterStarts[i] && page <= chapterStarts[i + 1] - 1) return i;
    return -1;
  }
  function syncBookmark() {
    const page = readBookmark(), mine = currentPage();
    const chapter = sections.findIndex((s) => s.id === state.chapter);
    // A fita continua "presa" enquanto você lê o mesmo capítulo do livro.
    const pressed = page > 0 && chapter >= 0 && chapterOfPage(page) === chapter;
    markButton.setAttribute("aria-pressed", String(pressed));
    markButton.setAttribute(
      "aria-label",
      pressed ? "Remover fita da página " + page + " do livro" : "Marcar página " + mine + " no livro",
    );
    markButton.title = pressed ? "Remover fita" : "Marcar página no livro";
    markButton.classList.toggle("marked", pressed);
    fita.hidden = page === 0;
    if (page > 0) {
      fita.innerHTML =
        icon("M6 3h12v18l-6-4-6 4z") +
        '<span class="reading-fita-text">Sua fita está na <strong>página ' +
        page +
        "</strong> do livro.</span>" +
        '<a href="index.html?pagina=' +
        page +
        "&edicao=" +
        editionId +
        '">Abrir no livro →</a>';
    }
  }
  markButton.addEventListener("click", () => {
    const page = readBookmark(), mine = currentPage();
    const chapter = sections.findIndex((s) => s.id === state.chapter);
    if (page > 0 && chapter >= 0 && chapterOfPage(page) === chapter) {
      try { localStorage.removeItem(bookmarkKey); } catch {}
      indicator.textContent = "Fita removida da capa do livro";
      markButton.classList.remove("pulse");
    } else {
      try { localStorage.setItem(bookmarkKey, String(mine)); } catch {}
      const anchor = anchorAtCurrent();
      if (anchor) storage.publish({ source: "continuous", anchor, updated: Date.now() });
      indicator.textContent = "Fita marcada na página " + mine + " do livro";
      markButton.classList.remove("pulse");
      void markButton.offsetWidth;
      markButton.classList.add("pulse");
    }
    syncBookmark();
  });
  function anchorAtCurrent() {
    const i = sections.findIndex((s) => s.id === state.chapter);
    if (i < 0) return "";
    const list = paragraphs[i];
    const p = list[Number.isInteger(state.paragraph) ? state.paragraph : 0] || list[list.length - 1];
    return p ? p.textContent.trim().slice(0, 180) : "";
  }
  addEventListener("storage", (e) => {
    if (e.key === bookmarkKey || e.key === null) syncBookmark();
  });

  let positionDirty = false;
  const save = () => {
    try {
      const current = storage.read(key);
      if (current && typeof current === "object") {
        if (themes.includes(current.theme)) state.theme = current.theme;
        if (Number.isFinite(current.size)) state.size = clamp(current.size, 17, 30);
      }
      if (positionDirty) { localStorage.setItem(key, JSON.stringify(state)); positionDirty = false; }
      if (indicator.textContent !== "Progresso salvo neste navegador") indicator.textContent = "Progresso salvo neste navegador";
    } catch {
      indicator.textContent = "Não foi possível salvar neste navegador";
    }
  };
  const header = () => bar.getBoundingClientRect().height + 12;
  function apply() {
    root.dataset.readingTheme = state.theme;
    root.style.setProperty("--reading-size", state.size + "px");
    theme.textContent = { dark: "Escuro", paper: "Papel", night: "Noite" }[state.theme];
    theme.setAttribute("aria-label", "Tema atual: " + theme.textContent + ". Alternar tema");
    theme.dataset.theme = state.theme;
    document.querySelector("#reading-smaller").disabled = state.size <= 17;
    document.querySelector("#reading-larger").disabled = state.size >= 30;
  }
  function restore(position) {
    const i = sections.findIndex((s) => s.id === position.chapter);
    if (i < 0) return;
    const p = Number.isInteger(position.paragraph) ? paragraphs[i][position.paragraph] : null;
    const section = sections[i];
    const top = p ? p.getBoundingClientRect().top : section.getBoundingClientRect().top + section.offsetHeight * position.offset;
    window.scrollTo(0, top + scrollY - header());
  }
  let frame = 0, timer = 0, pendingPosition = null;
  let lastInteraction = 0, activeChapter = "";
  addEventListener("scroll", () => { if (!document.hidden) lastInteraction = Date.now(); }, { passive: true });
  const shared = storage.position;
  function publishPosition() {
    if (!pendingPosition) return;
    const position = pendingPosition; pendingPosition = null;
    storage.publish(position);
  }
  function update() {
    frame = 0;
    const line = header();
    const first = sections[0].getBoundingClientRect().top;
    const lastSection = sections[sections.length - 1].getBoundingClientRect().bottom;
    progress.value = clamp(((line - first) / Math.max(1, lastSection - first)) * 100, 0, 100);
    if (lastSection <= innerHeight && first < line) progress.value = 100;
    progress.title = Math.round(progress.value) + "% lido";
    toTop.hidden = scrollY < innerHeight * 0.9;
    const i = sections.findIndex((s) => { const r = s.getBoundingClientRect(); return r.top <= line && r.bottom > line; });
    if (i < 0) return;
    const section = sections[i];
    let lo = 0, hi = paragraphs[i].length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (paragraphs[i][mid].getBoundingClientRect().bottom <= line) lo = mid + 1; else hi = mid; }
    if (lastInteraction && !document.hidden) positionDirty = true;
    state.chapter = section.id;
    state.paragraph = lo < paragraphs[i].length ? lo : null;
    state.offset = clamp((line - section.getBoundingClientRect().top) / Math.max(1, section.offsetHeight), 0, 1);
    resume.hidden = false;
    if (activeChapter !== section.id) {
      activeChapter = section.id;
      sections.forEach((s) => s.classList.toggle("current", s === section));
      document.querySelectorAll("#sumario a").forEach((a) => {
        if (a.getAttribute("href") === "#" + section.id) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
    }
    syncBookmark();
    const p = paragraphs[i][state.paragraph];
    if (p && lastInteraction && !document.hidden) pendingPosition = { source: "continuous", anchor: p.textContent.trim().slice(0, 180), updated: lastInteraction };
    clearTimeout(timer); timer = setTimeout(() => { save(); publishPosition(); }, 250);
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(update); }
  apply();
  function importInteractivePosition() {
    const incoming = shared();
    if (incoming?.source !== "interactive" || typeof incoming.anchor !== "string" || incoming.anchor.length < 12 || incoming.anchor.length > 180) return;
    const matches = [];
    paragraphs.forEach((ps, i) => ps.forEach((p, j) => { if (p.textContent.trim().startsWith(incoming.anchor)) matches.push({ chapter: sections[i].id, paragraph: j, offset: 0 }); }));
    if (matches.length === 1) Object.assign(state, matches[0]);
  }
  importInteractivePosition();
  syncBookmark();
  resume.hidden = !state.chapter;
  resume.addEventListener("click", () => { importInteractivePosition(); restore({ ...state }); });
  theme.addEventListener("click", () => {
    state.theme = themes[(themes.indexOf(state.theme) + 1) % themes.length];
    storage.merge(storage.keys.settings, { paper: storage.interactivePreferences(state).paper });
    storage.merge(key, { theme: state.theme });
    apply(); save();
  });
  for (const [id, delta] of [["reading-smaller", -1], ["reading-larger", 1]]) {
    document.querySelector("#" + id).addEventListener("click", () => {
      const inBook = sections.some((s) => { const r = s.getBoundingClientRect(); return r.top <= header() && r.bottom > header(); });
      if (inBook) update();
      const position = { ...state };
      state.size = clamp(state.size + delta, 17, 30);
      storage.merge(storage.keys.settings, { size: storage.interactivePreferences(state).size });
      storage.merge(key, { size: state.size });
      apply();
      if (inBook) restore(position);
      save(); schedule();
    });
  }
  addEventListener("storage", (e) => {
    if (e.key !== key) return;
    const current = storage.read(key);
    if (!current) return;
    const before = { ...state };
    if (themes.includes(current.theme)) state.theme = current.theme;
    if (Number.isFinite(current.size)) state.size = clamp(current.size, 17, 30);
    if (before.theme !== state.theme || before.size !== state.size) {
      apply();
      if (before.size !== state.size && sections.some((s) => { const r = s.getBoundingClientRect(); return r.top <= header() && r.bottom > header(); })) restore(before);
    }
  });
  // Sections fade in as they enter the reading area; opacity never changes layout.
  if (typeof IntersectionObserver !== "undefined" && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.remove("watch");
        observer.unobserve(entry.target);
      }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0 });
    sections.forEach((section) => {
      const rect = section.getBoundingClientRect();
      if (rect.top < innerHeight) return;
      section.classList.add("watch");
      observer.observe(section);
    });
  }
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule);
  document.addEventListener("visibilitychange", () => { if (document.hidden) { clearTimeout(timer); save(); publishPosition(); } });
  addEventListener("pagehide", () => { clearTimeout(timer); save(); publishPosition(); });
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(() => { root.style.scrollPaddingTop = header() + "px"; schedule(); }).observe(bar);
  schedule();
})();
