/* Catálogo local. Consultas não incluem anotações particulares. */
(() => {
  "use strict";
  const panel = document.querySelector("#acervo");
  const trigger = document.querySelector("#explore");
  const input = panel.querySelector("input");
  const results = panel.querySelector("#acervo-results");
  const status = panel.querySelector("#acervo-status");
  const { indexFor, normalize, visit } = window.LibraryIndex;
  const available = books.filter((book) => book.data);
  function make(tag, text, cls) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    return el;
  }
  function action(label, fn, cls) {
    const el = make("button", label, cls);
    el.type = "button";
    el.onclick = fn;
    return el;
  }
  function read(book, page) {
    panel.close();
    visit(book, page);
  }
  function card(book) {
    const { pageText, totalWords } = indexFor(book.data);
    const entry = make("div", "", "volume-card");
    const jacket = make("img");
    jacket.src = book.image;
    jacket.alt = "";
    const copy = make("div");
    const notebook = book.store.read(book.store.keys.notebook);
    const shared = book.store.position();
    const saved = notebook?.edition === book.code ? notebook.progress?.page : 0;
    const resume =
      shared?.source === "continuous" ||
      (Number.isInteger(saved) && saved > 0 && saved <= pageText.length);
    const start = action(resume ? "Continuar leitura" : "Começar a ler", () => read(book), "primary");
    const links = make("div", "", "formats-list");
    for (const [title, path] of [
      ["Texto", book.path],
      ["EPUB", book.epub],
    ]) {
      const a = make("a", title);
      a.href = path;
      if (path === book.epub) a.download = "";
      a.setAttribute("aria-label", title + " · " + book.title);
      links.append(a);
    }
    if (book.id === "ensaio") {
      const sources = make("a", "Fontes");
      sources.href = "ensaio/fontes.html";
      links.append(sources);
    }
    const contents = action("Sumário", () => {
      const heading = panel.querySelector("#contents-" + book.id);
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: "start" });
    });
    contents.setAttribute("aria-label", "Sumário · " + book.title);
    links.prepend(contents);
    const mark = readRibbon(book);
    if (mark) links.append(action("Fita · " + mark, () => read(book, mark)));
    const minutes = Math.ceil(totalWords / 200);
    const time = minutes < 60 ? minutes + " min" : Math.floor(minutes / 60) + " h" + (minutes % 60 ? " " + minutes % 60 + " min" : "");
    const unit = book.data.topics ? "seções" : "capítulos";
    const metadata = make("small", book.data.chapters.length + " " + unit + " · " +
      pageText.length.toLocaleString("pt-BR") + " páginas", "book-meta");
    metadata.append(make("span", "≈ " + time + " de leitura"));
    copy.append(
      metadata,
      make("h3", book.title),
      start,
      links,
    );
    entry.append(jacket, copy);
    return entry;
  }
  function choice(book, index, title, excerpt) {
    const el = action("", () => read(book, index + 1), "result-row");
    el.append(make("small", book.title + " · pág. " + (index + 1)), make("strong", title));
    if (excerpt) el.append(make("span", excerpt));
    return el;
  }
  function browse() {
    const list = make("div", "", "volume-grid");
    for (const book of available) list.append(card(book));
    results.append(list);
    const group = make("div", "", "routes");
    const passages = [
      ["setas", 1, "A tecla que faltava"],
      ["ensaio", 15, "Por que nove acertos podem valer metade?"],
      ["setas", 73, "Seis estrelas"],
      ["ensaio", 301, "A cozinha que você inventou"],
    ];
    for (const [id, page, label] of passages) {
      const book = available.find((b) => b.id === id);
      if (book?.data.pages[page - 1]) group.append(choice(book, page - 1, label));
    }
    results.append(make("h3", "Por onde entrar?"), group);
    for (const book of available) {
      const { chapters, pages, topics } = book.data;
      const heading = make("h3", book.title + (topics ? " · Temas" : " · Capítulos"));
      heading.id = "contents-" + book.id;
      heading.tabIndex = -1;
      const routes = make("div", "", "routes contents");
      const groups = new Map();
      for (const [i, [start, label]] of (topics || []).entries()) {
        const end = (topics[i + 1]?.[0] ?? pages.length + 1) - 1;
        const list = make("details");
        const summary = make("summary", label);
        summary.append(make("small", "Páginas " + start + "–" + end));
        list.append(summary);
        groups.set(start, list);
        routes.append(list);
      }
      let container = routes;
      for (const [i, [start, title]] of chapters.entries()) {
        container = groups.get(start) || container;
        const end = (chapters[i + 1]?.[0] ?? pages.length + 1) - 1;
        const row = action(title, () => read(book, start), "chapter-entry");
        row.append(make("small", "Páginas " + start + "–" + end));
        container.append(row);
      }
      const back = action("↑ Voltar às capas", () => {
        panel.scrollTop = 0;
        input.focus({ preventScroll: true });
      }, "back-to-books");
      const bar = make("div", "", "contents-bar");
      bar.append(back);
      const section = make("section");
      section.setAttribute("aria-labelledby", heading.id);
      section.append(heading, bar, routes);
      results.append(section);
    }
  }
  function search() {
    results.replaceChildren();
    status.textContent = "";
    const query = normalize(input.value.trim());
    if (!query) return browse();
    const jump = /^(?:p(?:ag(?:ina)?)?\.?\s*|#)(\d+)$/.exec(query);
    if (jump) {
      const number = Number(jump[1]);
      const volumes = available.filter(book => number > 0 && number <= book.data.pages.length);
      for (const book of volumes) {
        const page = indexFor(book.data).pageText[number - 1];
        results.append(choice(book, number - 1, page.chapter, page.text.slice(0, 125) + "…"));
      }
      status.textContent = volumes.length ? "Ir para a página " + number : "Página fora do acervo.";
      return;
    }
    if (query.length < 2) {
      status.textContent = "Digite pelo menos duas letras.";
      return;
    }
    const matches = [];
    for (const book of available) {
      const titleMatch = normalize(book.title).includes(query);
      const { pageText } = indexFor(book.data);
      const topicHits = new Map((book.data.topics || []).filter(([, title]) => normalize(title).includes(query)));
      pageText.forEach((p, i) => {
        const at = p.normalized.indexOf(query);
        const first = i === 0 || p.chapter !== pageText[i - 1].chapter;
        if (
          at < 0 &&
          !topicHits.has(i + 1) &&
          !p.source.includes(query) &&
          !(first && p.chapterKey.includes(query)) &&
          !(titleMatch && i === 0)
        )
          return;
        const from = Math.max(0, at - 42),
          to = Math.max(130, at + query.length + 62);
        const excerpt =
          at < 0 && p.source.includes(query)
            ? p.reference
            : (from ? "…" : "") + p.text.slice(from, to) + (to < p.text.length ? "…" : "");
        matches.push(() => choice(book, i, topicHits.get(i + 1) || p.chapter, excerpt));
      });
    }
    status.textContent =
      matches.length === 0
        ? "Nenhum resultado. Tente uma palavra mais curta."
        : matches.length === 1
          ? "1 página encontrada"
          : matches.length + " páginas encontradas";
    let offset = 0;
    const more = action("Mostrar mais", () => show(true), "primary");
    function show(focus) {
      const batch = matches.slice(offset, offset + 8).map((fn) => fn());
      more.remove();
      results.append(...batch);
      offset += batch.length;
      if (offset < matches.length) results.append(more);
      if (focus) batch[0]?.focus();
    }
    show(false);
  }
  input.oninput = search;
  function open() {
    if (!main.classList.contains("ready") || document.querySelector("dialog[open]")) return;
    dismiss();
    input.value = "";
    search();
    panel.showModal();
    panel.scrollTop = 0;
    sound("click");
  }
  trigger.onclick = open;
  document.addEventListener("keydown", (event) => {
    if (
      (event.metaKey || event.ctrlKey) &&
      event.key.toLowerCase() === "k" &&
      !document.querySelector("dialog[open]")
    ) {
      event.preventDefault();
      open();
      if (panel.open) input.focus();
    }
  });
})();
