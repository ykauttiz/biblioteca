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
  const item = window.catalogueBooks.find((b) => b.id === root.dataset.book) || window.catalogueBooks[0];
  const storage = item.store;
  const key = storage.keys.continuous;
  const bookmarkKey = storage.keys.bookmark;
  const editionId = item.code;
  // Cada contagem liga uma página física à sequência de parágrafos no HTML.
  // Evita transferir e interpretar uma segunda cópia do livro.
  const counts = JSON.parse(document.querySelector("#page-counts").textContent);
  const totalPages = counts.length;
  const chapterStarts = [];
  const themes = ["dark", "paper", "night"];
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const icon = (d) =>
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    d +
    '"/></svg>';
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(key));
  } catch {}
  // Conserva a posição e a tipografia do leitor antigo, uma única vez.
  if (item.id === "ensaio" && !saved) {
    const page = storage.read("ensaio-v1-last");
    const passage = Number.isInteger(page) && document.getElementById("p" + page);
    const font = storage.read("ensaio-v1-size");
    const night = storage.read("ensaio-v1-night");
    saved = {};
    if (night === 0 || night === 1) saved.theme = night ? "night" : "paper";
    if (Number.isFinite(font)) saved.size = font;
    if (passage) {
      const chapter = passage.closest("section");
      saved.chapter = chapter.id;
      saved.paragraph = [...chapter.querySelectorAll("p")].indexOf(passage.querySelector("p"));
    }
    if (Object.keys(saved).length) storage.merge(key, saved);
  }
  const prior = storage.continuousPreferences(storage.read(storage.keys.settings));
  const state = {
    theme: themes.includes(saved?.theme) ? saved.theme : prior.theme || "dark",
    size: Number.isFinite(saved?.size) ? clamp(saved.size, 17, 30) : prior.size || 21,
    chapter: sections.some((s) => s.id === saved?.chapter) ? saved.chapter : "",
    offset: Number.isFinite(saved?.offset) ? clamp(saved.offset, 0, 1) : 0,
    paragraph: Number.isInteger(saved?.paragraph) && saved.paragraph >= 0 ? saved.paragraph : null,
  };
  const paragraphs = sections.map((s) => [...s.querySelectorAll("p")]);
  let cursor = 0;
  const pageForParagraph = paragraphs.map((list) => {
    const pages = [];
    chapterStarts.push(cursor + 1);
    while (pages.length < list.length && cursor < counts.length) {
      const count = counts[cursor++];
      for (let j = 0; j < count; j++) pages.push(cursor);
    }
    return pages;
  });
  chapterStarts.push(totalPages + 1);
  sections.forEach((section, i) => {
    const prev = sections[i - 1],
      next = sections[i + 1];
    const start = chapterStarts[i],
      end = chapterStarts[i + 1] - 1;
    const words = paragraphs[i].reduce(
      (sum, p) => sum + p.textContent.trim().split(/\s+/).filter(Boolean).length,
      0,
    );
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
        a.innerHTML =
          "<small>Capítulo anterior</small><span>" +
          (prev.querySelector("h2")?.textContent || "") +
          "</span>";
        nav.append(a);
      }
      if (next) {
        const a = document.createElement("a");
        a.className = "next";
        a.href = "#" + next.id;
        a.innerHTML =
          "<small>Próximo capítulo</small><span>" +
          (next.querySelector("h2")?.textContent || "") +
          "</span>";
        nav.append(a);
      }
      section.append(nav);
    }
  });
  // A busca usa os parágrafos da própria edição, inclusive durante a leitura offline.
  const summary = document.querySelector("#sumario");
  if (summary) {
    const search = document.createElement("div");
    search.className = "find-text";
    search.innerHTML =
      '<label for="find-text">Buscar no livro</label><input type="search" id="find-text" placeholder="Digite uma palavra ou trecho" maxlength="120"><small role="status"></small><div class="hits"></div>';
    summary.querySelector("h2").after(search);
    const input = search.querySelector("input");
    const hits = search.querySelector(".hits");
    const clean = (str) =>
      str
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLocaleLowerCase("pt-BR");
    let rows;
    input.oninput = () => {
      const query = clean(input.value.trim());
      hits.replaceChildren();
      const status = search.querySelector("small");
      status.textContent = "";
      if (query.length < 2) return;
      rows ??= sections.flatMap((section, i) =>
        [...section.querySelectorAll("p,h2,h3,.source")].map((node, j) => {
          node.id ||= "trecho-" + i + "-" + j;
          const label = node.closest(".passage")?.querySelector("h3") || section.querySelector("h2");
          return { node, label: label.textContent, text: clean(node.textContent) };
        }),
      );
      const matching = [];
      let count = 0;
      for (const row of rows) {
        if (!row.text.includes(query)) continue;
        count++;
        if (matching.length < 12) matching.push(row);
      }
      status.textContent = !matching.length
        ? "Nenhum trecho encontrado"
        : count > 12
          ? "Primeiros 12 de " + count + " resultados"
          : count === 1 ? "1 resultado" : count + " resultados";
      for (const { node, text, label } of matching) {
        const link = document.createElement("a");
        const start = Math.max(0, text.indexOf(query) - 32);
        link.href = "#" + node.id;
        link.textContent =
          label +
          " · " +
          (start ? "…" : "") +
          node.textContent.slice(start, start + 110) +
          (text.length > start + 110 ? "…" : "");
        link.onclick = () => {
          node.tabIndex = -1;
          node.focus({ preventScroll: true });
        };
        hits.append(link);
      }
    };
  }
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
    window.scrollTo({
      top: 0,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  });
  function readBookmark() {
    try {
      const n = Number(localStorage.getItem(bookmarkKey));
      return Number.isInteger(n) && n >= 1 && n <= totalPages ? n : 0;
    } catch {
      return 0;
    }
  }
  function currentPage() {
    const i = sections.findIndex((s) => s.id === state.chapter);
    if (i < 0) return 1;
    const list = paragraphs[i];
    const at = state.paragraph ?? list.length - 1;
    const start = chapterStarts[i],
      end = chapterStarts[i + 1] - 1;
    return (
      pageForParagraph[i][at] ??
      clamp(Math.round(start + (at / Math.max(1, list.length - 1)) * (end - start)), start, end)
    );
  }
  let renderedBookmark = -1,
    renderedPage = -1;
  function syncBookmark() {
    const page = readBookmark(),
      mine = currentPage();
    if (renderedBookmark === page && renderedPage === mine) return;
    renderedPage = mine;
    const pressed = page === mine;
    markButton.querySelector("span").textContent = pressed ? "Retirar fita" : "Marcar página";
    markButton.setAttribute("aria-pressed", String(pressed));
    markButton.setAttribute(
      "aria-label",
      pressed ? "Remover fita da página " + page + " do livro" : "Marcar página " + mine + " no livro",
    );
    markButton.title = pressed ? "Remover fita" : "Marcar página no livro";
    markButton.classList.toggle("marked", pressed);
    if (renderedBookmark === page) return;
    renderedBookmark = page;
    fita.hidden = page === 0;
    if (page > 0) {
      fita.innerHTML =
        icon("M6 3h12v18l-6-4-6 4z") +
        '<span class="reading-fita-text">Sua fita está na <strong>página ' +
        page +
        "</strong> do livro.</span>" +
        '<a href="' +
        (item.id === "ensaio" ? "../" : "") +
        "index.html?pagina=" +
        page +
        "&edicao=" +
        editionId +
        '">Abrir no livro →</a>';
    }
  }
  markButton.addEventListener("click", () => {
    const page = readBookmark(),
      mine = currentPage();
    if (page === mine) {
      try {
        localStorage.removeItem(bookmarkKey);
      } catch {
        indicator.textContent = "Não foi possível retirar a fita";
        return;
      }
      indicator.textContent = "Fita removida da capa do livro";
      markButton.classList.remove("pulse");
    } else {
      try {
        localStorage.setItem(bookmarkKey, String(mine));
      } catch {
        indicator.textContent = "Não foi possível guardar a fita";
        return;
      }
      const anchor = anchorAtCurrent();
      if (anchor)
        storage.publish({
          source: "continuous",
          anchor,
          page: mine,
          edition: editionId,
          updated: Date.now(),
        });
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
      if (positionDirty) {
        localStorage.setItem(key, JSON.stringify(state));
        positionDirty = false;
      }
      if (indicator.textContent !== "Progresso salvo neste navegador")
        indicator.textContent = "Progresso salvo neste navegador";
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
    const top = p
      ? p.getBoundingClientRect().top
      : section.getBoundingClientRect().top + section.offsetHeight * position.offset;
    window.scrollTo({ top: top + scrollY - header(), behavior: "instant" });
  }
  // Leitura guiada. O texto permanece selecionável e a rolagem continua livre.
  const guide = document.createElement("button");
  guide.type = "button";
  guide.id = "reading-guide";
  guide.title = "Leitura guiada por parágrafo";
  guide.setAttribute("aria-pressed", "false");
  guide.setAttribute("aria-label", "Leitura guiada por parágrafo");
  guide.innerHTML = icon("M4 5h16M4 19h16M2 9h20v6H2z") + "Guia";
  bar.insertBefore(guide, tools);
  const dock = document.createElement("div");
  dock.id = "guide-dock";
  dock.hidden = true;
  dock.setAttribute("role", "group");
  dock.setAttribute("aria-label", "Guia de leitura");
  dock.innerHTML = `
    <button type="button" aria-label="Voltar no texto" aria-keyshortcuts="ArrowLeft">${icon("M15 5l-7 7 7 7")}</button>
    <output aria-live="polite"></output>
    <button type="button" aria-label="Avançar no texto" aria-keyshortcuts="ArrowRight">${icon("M9 5l7 7-7 7")}</button>
    <button type="button" aria-label="Sair da leitura guiada" aria-keyshortcuts="Escape">${icon("M6 6l12 12M6 18L18 6")}</button>`;
  document.body.append(dock);
  const [back, forward, leave] = dock.querySelectorAll("button");
  const label = dock.querySelector("output");
  const remaining = paragraphs.map((list) => {
    let words = 0;
    return list
      .slice()
      .reverse()
      .map((p) => (words += p.textContent.trim().split(/\s+/).length))
      .reverse();
  });
  let guided = false,
    active = null,
    pinned = null;
  function highlight(i, j) {
    const p = paragraphs[i][j];
    if (active?.p === p) return;
    active?.p.classList.remove("guide-current");
    active = { i, j, p };
    p.classList.add("guide-current");
    label.textContent = "Cap. " + (i + 1) + "  ·  " + (j + 1) + "/" + paragraphs[i].length;
    const eta = document.createElement("small");
    eta.textContent = "≈ " + Math.ceil(remaining[i][j] / 200) + " min no capítulo";
    label.append(eta);
  }
  function focusParagraph(i, j) {
    if (!paragraphs[i]?.[j]) return;
    pinned = { i, j };
    highlight(i, j);
    lastInteraction = Date.now();
    const top = scrollY + active.p.getBoundingClientRect().top - header() - 8;
    window.scrollTo({ top, behavior: Math.abs(top - scrollY) > innerHeight ? "instant" : "auto" });
    schedule();
  }
  function toggleGuide(on) {
    guided = on;
    guide.setAttribute("aria-pressed", String(on));
    root.classList.toggle("guided", on);
    dock.hidden = !on;
    if (on) {
      const i = Math.max(
        0,
        sections.findIndex((s) => s.id === state.chapter),
      );
      focusParagraph(i, paragraphs[i][state.paragraph] ? state.paragraph : 0);
    } else {
      active?.p.classList.remove("guide-current");
      active = pinned = null;
      schedule();
    }
  }
  function step(direction) {
    if (!active) return;
    let { i, j, p } = active;
    // Se o parágrafo for mais alto que a tela, avance em blocos com uma linha de sobreposição.
    let rect = p.getBoundingClientRect();
    const bottom = dock.getBoundingClientRect().top - 10;
    if (pinned && rect.top > header() + 10) {
      window.scrollBy({ top: rect.top - header() - 8, behavior: "instant" });
      rect = p.getBoundingClientRect();
    }
    const stride = Math.max(32, bottom - header() - state.size * 2.5);
    if ((direction > 0 && rect.bottom > bottom + 2) || (direction < 0 && rect.top < header() - 2)) {
      const delta =
        direction > 0
          ? Math.min(stride, rect.bottom - bottom)
          : Math.max(-stride, rect.top - header() + 8);
      window.scrollBy({ top: delta, behavior: "instant" });
      return;
    }
    j += direction;
    if (j < 0 && i > 0) j = paragraphs[--i].length - 1;
    else if (j >= paragraphs[i].length && i < sections.length - 1) {
      i++;
      j = 0;
    }
    if (!paragraphs[i]?.[j]) {
      if (direction > 0) {
        toggleGuide(false);
        guide.focus({ preventScroll: true });
        document.querySelector(".autograph")?.scrollIntoView({ block: "center" });
      }
      return;
    }
    focusParagraph(i, j);
  }
  guide.addEventListener("click", () => toggleGuide(!guided));
  leave.addEventListener("click", () => {
    toggleGuide(false);
    guide.focus({ preventScroll: true });
  });
  back.addEventListener("click", () => step(-1));
  forward.addEventListener("click", () => step(1));
  document.addEventListener("keydown", (e) => {
    if (e.target.closest?.("input,textarea,select,summary,[contenteditable]")) return;
    if (!guided || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return;
    if (e.key === "Escape") leave.click();
    else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      step(e.key === "ArrowRight" ? 1 : -1);
    } else if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(e.key))
      pinned = null;
  });
  for (const event of ["wheel", "touchmove", "pointerdown"]) {
    addEventListener(
      event,
      (e) => {
        if (guided && !dock.contains(e.target) && !bar.contains(e.target)) pinned = null;
      },
      { passive: true },
    );
  }
  document.addEventListener("click", (e) => {
    if (!guided) return;
    if (e.target.closest("a, #reading-top, #reading-resume")) {
      toggleGuide(false);
      return;
    }
    const p = e.target.closest("section p");
    if (!p || !window.getSelection()?.isCollapsed) return;
    const i = sections.indexOf(p.closest("section"));
    if (i >= 0) focusParagraph(i, paragraphs[i].indexOf(p));
  });

  let frame = 0,
    timer = 0,
    pendingPosition = null;
  let lastInteraction = 0,
    activeChapter = "";
  addEventListener(
    "scroll",
    () => {
      if (!document.hidden) lastInteraction = Date.now();
    },
    { passive: true },
  );
  const shared = storage.position;
  function publishPosition() {
    if (!pendingPosition) return;
    const position = pendingPosition;
    pendingPosition = null;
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
    let i = pinned?.i;
    if (i == null) {
      let low = 0,
        high = sections.length;
      while (low < high) {
        const mid = (low + high) >> 1;
        if (sections[mid].getBoundingClientRect().bottom <= line) low = mid + 1;
        else high = mid;
      }
      i = low < sections.length && sections[low].getBoundingClientRect().top <= line + 1 ? low : -1;
    }
    if (i < 0) {
      if (guided && first > innerHeight) toggleGuide(false);
      return;
    }
    const section = sections[i];
    let lo = 0,
      hi = paragraphs[i].length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (paragraphs[i][mid].getBoundingClientRect().bottom <= line) lo = mid + 1;
      else hi = mid;
    }
    // A figura e a legenda pertencem à página que acabou de ser lida.
    if (
      !pinned &&
      lo > 0 &&
      lo < paragraphs[i].length &&
      pageForParagraph[i][lo] !== pageForParagraph[i][lo - 1]
    ) {
      const passage = paragraphs[i][lo - 1].closest(".passage");
      if (passage && passage.getBoundingClientRect().bottom > line) lo--;
    }
    if (pinned) lo = pinned.j;
    if (guided) {
      lo = Math.min(lo, paragraphs[i].length - 1);
      highlight(i, lo);
    }
    if (lastInteraction && !document.hidden) positionDirty = true;
    state.chapter = section.id;
    state.paragraph = Math.min(lo, paragraphs[i].length - 1);
    state.offset = clamp(
      (line - section.getBoundingClientRect().top) / Math.max(1, section.offsetHeight),
      0,
      1,
    );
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
    if (p && lastInteraction && !document.hidden)
      pendingPosition = {
        source: "continuous",
        page: currentPage(),
        edition: editionId,
        anchor: p.textContent.trim().slice(0, 180),
        updated: lastInteraction,
      };
    clearTimeout(timer);
    timer = setTimeout(() => {
      save();
      publishPosition();
    }, 250);
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  apply();
  function importInteractivePosition() {
    const incoming = shared();
    if (
      incoming?.source === "interactive" &&
      incoming.edition === editionId &&
      Number.isInteger(incoming.page) &&
      incoming.page >= 1 &&
      incoming.page <= totalPages
    ) {
      const i = chapterStarts.findIndex((first) => first > incoming.page) - 1;
      const j = pageForParagraph[i]?.indexOf(incoming.page);
      if (j >= 0) {
        Object.assign(state, { chapter: sections[i].id, paragraph: j, offset: 0 });
        return;
      }
    }
    if (
      incoming?.source !== "interactive" ||
      typeof incoming.anchor !== "string" ||
      incoming.anchor.length < 12 ||
      incoming.anchor.length > 180
    )
      return;
    const matches = [];
    paragraphs.forEach((ps, i) =>
      ps.forEach((p, j) => {
        if (p.textContent.trim().startsWith(incoming.anchor))
          matches.push({ chapter: sections[i].id, paragraph: j, offset: 0 });
      }),
    );
    if (matches.length === 1) Object.assign(state, matches[0]);
  }
  importInteractivePosition();
  syncBookmark();
  resume.hidden = !state.chapter;
  resume.addEventListener("click", () => {
    importInteractivePosition();
    restore({ ...state });
  });
  theme.addEventListener("click", () => {
    state.theme = themes[(themes.indexOf(state.theme) + 1) % themes.length];
    storage.merge(storage.keys.settings, { paper: storage.interactivePreferences(state).paper });
    storage.merge(key, { theme: state.theme });
    apply();
    save();
  });
  for (const [id, delta] of [
    ["reading-smaller", -1],
    ["reading-larger", 1],
  ]) {
    document.querySelector("#" + id).addEventListener("click", () => {
      const inBook = sections.some((s) => {
        const r = s.getBoundingClientRect();
        return r.top <= header() && r.bottom > header();
      });
      if (inBook) update();
      const position = { ...state };
      state.size = clamp(state.size + delta, 17, 30);
      storage.merge(storage.keys.settings, { size: storage.interactivePreferences(state).size });
      storage.merge(key, { size: state.size });
      apply();
      if (inBook) restore(position);
      save();
      schedule();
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
      if (
        before.size !== state.size &&
        sections.some((s) => {
          const r = s.getBoundingClientRect();
          return r.top <= header() && r.bottom > header();
        })
      )
        restore(before);
    }
  });
  // Sections fade in as they enter the reading area; opacity never changes layout.
  if (
    typeof IntersectionObserver !== "undefined" &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.remove("watch");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0 },
    );
    sections.forEach((section) => {
      const rect = section.getBoundingClientRect();
      if (rect.top < innerHeight) return;
      section.classList.add("watch");
      observer.observe(section);
    });
  }
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      clearTimeout(timer);
      save();
      publishPosition();
    }
  });
  addEventListener("pagehide", () => {
    clearTimeout(timer);
    save();
    publishPosition();
  });
  if (typeof ResizeObserver !== "undefined")
    new ResizeObserver(() => {
      root.style.scrollPaddingTop = header() + "px";
      schedule();
    }).observe(bar);
  schedule();
})();
