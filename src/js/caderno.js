/* Local reading notebook. Never sends reading history or notes over the network. */
(() => {
  "use strict";
  const desk = document.querySelector("#desk");
  if (!desk || typeof edition === "undefined") return;
  const el = (id) => document.getElementById(id);
  let storage = activeBook.store;
  let key = storage.keys.notebook;
  let editionId = activeBook.code;
  let maxPage = edition.pages.length;
  const { indexFor, normalize } = window.BookText;
  let { pageText, cumulative, totalWords } = indexFor(edition);
  const clueKey = storage.keys.clues;
  const clueRows = typeof stories !== "undefined" ? stories : [];
  const totalClues = clueRows.reduce((sum, row) => sum + row.length, 0);
  const clueOf = (n) => (typeof clue === "function" ? clue(n) || "" : "");
  function readClues() {
    try {
      const raw = JSON.parse(localStorage.getItem(clueKey));
      return Array.isArray(raw)
        ? raw.filter((n) => Number.isInteger(n) && n >= 0 && n < totalClues)
        : [];
    } catch {
      return [];
    }
  }
  const empty = () => ({ version: 1, edition: editionId, progress: null, notes: [], visited: [] });
  let state = empty(),
    storageAvailable = true,
    scrollTimer,
    pausedCapture = false;
  const validPage = (p) => Number.isInteger(p) && p >= 1 && p <= maxPage;
  const anchorFor = (p) => pageText[p - 1]?.paragraphs[0]?.slice(0, 180) || "";
  function resolvePage(item, sourceEdition) {
    if (!item || typeof item !== "object") return null;
    if (sourceEdition === editionId && validPage(item.page)) return item.page;
    if (typeof item.anchor === "string" && item.anchor.length >= 12 && item.anchor.length <= 180) {
      const matches = pageText.flatMap((p, i) =>
        p.paragraphs.some((t) => t.startsWith(item.anchor)) ? [i + 1] : [],
      );
      if (matches.length === 1) return matches[0];
    }
    return null;
  }
  function validate(raw) {
    if (
      !raw ||
      raw.version !== 1 ||
      typeof raw.edition !== "string" ||
      !Array.isArray(raw.notes) ||
      raw.notes.length > 500
    )
      throw Error("Formato de caderno inválido.");
    const clean = empty();
    if (raw.edition === editionId && Array.isArray(raw.visited))
      clean.visited = [...new Set(raw.visited.filter(validPage))].slice(0, maxPage);
    const p = resolvePage(raw.progress, raw.edition);
    if (p)
      clean.progress = {
        page: p,
        anchor: anchorFor(p),
        fraction:
          raw.edition === editionId && Number.isFinite(raw.progress.fraction)
            ? Math.max(0, Math.min(1, raw.progress.fraction))
            : 0,
      };
    const usedIds = new Set();
    const reserved = new Set(
      raw.notes.filter((n) => Number.isSafeInteger(n?.id) && n.id > 0).map((n) => n.id),
    );
    let nextId = 1;
    for (const n of raw.notes) {
      if (!n || typeof n.text !== "string" || !n.text.trim() || n.text.length > 2000)
        throw Error("Anotação inválida.");
      const page = resolvePage(n, raw.edition);
      let id = n.id;
      if (!Number.isSafeInteger(id) || id < 1 || usedIds.has(id)) {
        while (reserved.has(nextId) || usedIds.has(nextId)) nextId++;
        id = nextId++;
      }
      usedIds.add(id);
      clean.notes.push({
        id,
        page: page || null,
        anchor: page ? anchorFor(page) : "",
        text: n.text.trim(),
      });
    }
    return clean;
  }
  // Compare against the snapshot we actually read. A hidden tab must never
  // overwrite a newer notebook merely because the reader is being closed.
  let snapshot = null;
  try {
    const saved = localStorage.getItem(key);
    if (saved) state = validate(JSON.parse(saved));
    snapshot = saved;
  } catch {
    storageAvailable = false;
  }
  function status(message) {
    el("desk-status").textContent = message;
  }
  let restoring = false;
  function persist(automatic = false) {
    if (restoring) return true;
    try {
      const serialized = JSON.stringify(state);
      if (localStorage.getItem(key) !== snapshot) {
        if (automatic) reloadNotebook();
        else storageAvailable = false;
        return false;
      }
      if (serialized !== snapshot) localStorage.setItem(key, serialized);
      snapshot = serialized;
      storageAvailable = true;
    } catch {
      storageAvailable = false;
    }
    return storageAvailable;
  }
  function currentPage() {
    return reader.open && validPage(focusPage) && position > 0 && position < last ? focusPage : null;
  }
  function capture(fraction = null, save = true, share = true) {
    if (restoring || pausedCapture || !reader.open || opening || motion || position === 0) return;
    const page = position === last ? maxPage : currentPage();
    if (!page) return;
    const article = pages.querySelector('[data-page="' + page + '"] article');
    if (fraction === null) {
      const range = article ? article.scrollHeight - article.clientHeight : 0;
      fraction =
        position === last ? 1 : range > 1 ? Math.max(0, Math.min(1, article.scrollTop / range)) : 0;
    }
    state.progress = { page, anchor: anchorFor(page), fraction };
    if (!state.visited.includes(page)) state.visited.push(page);
    if (save) persist(true);
    const anchor = anchorFor(page);
    if (!restoring && share && !document.hidden)
      storage.publish({ source: "interactive", anchor, page, edition: editionId, updated: Date.now() });
  }
  document.addEventListener("biblioteca-position", () => {
    clearTimeout(scrollTimer);
    if (!desk.open) pausedCapture = false;
    capture();
  });
  document.addEventListener("biblioteca-scroll", () => {
    if (!desk.open) pausedCapture = false;
    capture(null, false);
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => persist(true), 250);
  });
  document.addEventListener("biblioteca-closing", () => {
    clearTimeout(scrollTimer);
    if (!pausedCapture) persist(true);
    pendingRestore = null;
  });
  reader.addEventListener("close", () => {
    clearTimeout(scrollTimer);
    if (!pausedCapture) persist(true);
    pendingRestore = null;
  });
  // Persist on leaving the page even if the scroll debounce has not fired.
  addEventListener("pagehide", () => {
    clearTimeout(scrollTimer);
    if (!pausedCapture) persist(true);
  });
  let pendingRestore = null;
  document.addEventListener("biblioteca-position", () => {
    if (
      !pendingRestore ||
      opening ||
      motion ||
      !reader.open ||
      !pair(position).includes(pendingRestore.page)
    )
      return;
    const target = pendingRestore;
    pendingRestore = null;
    const article = pages.querySelector('[data-page="' + target.page + '"] article');
    if (article) {
      article.scrollTop = target.fraction * Math.max(0, article.scrollHeight - article.clientHeight);
      focusPage = target.page;
      capture(target.fraction);
    }
  });
  function go(page, fraction = 0) {
    if (!validPage(page)) return;
    desk.close();
    if (menu.open) menu.close();
    pausedCapture = false;
    pendingRestore = { page, fraction };
    if (reader.open) {
      jumpTo(page);
      if (pendingRestore) document.dispatchEvent(new Event("biblioteca-position"));
    } else openReader(page);
  }
  // O acervo usa o mesmo índice da busca e a mesma restauração de rolagem.
  window.LibraryIndex = Object.freeze({
    indexFor,
    normalize,
    visit(book, page) {
      if (!selectBook(book)) return;
      if (page) return go(page);
      reloadNotebook();
      const shared = sharedPage();
      go(shared || state.progress?.page || 1, shared ? 0 : state.progress?.fraction || 0);
    },
  });
  function sharedPage() {
    try {
      const p = storage.position();
      return p?.source === "continuous" && typeof p.anchor === "string" && p.anchor.length <= 180
        ? resolvePage(p, p.edition)
        : null;
    } catch {
      return null;
    }
  }
  function readBookmark() {
    try {
      const n = Number(localStorage.getItem(storage.keys.bookmark));
      return Number.isInteger(n) && n >= 1 && n <= maxPage ? n : 0;
    } catch {
      return 0;
    }
  }
  function syncFita() {
    const box = el("desk-fita"),
      label = el("desk-fita-text");
    if (!box || !label) return;
    const page = readBookmark();
    box.hidden = !page;
    if (page) label.textContent = "Sua fita está na página " + page;
  }
  const iconPaths = {
    open: '<path d="M4 5.5c2.6-.9 5.4-.6 8 1 2.6-1.6 5.4-1.9 8-1V19c-2.6-.9-5.4-.6-8 1-2.6-1.6-5.4-1.9-8-1Z"/><path d="M12 6.5V20"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    save: '<path d="M6 3h12v18l-6-4-6 4z"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    edit: '<path d="M4 20h4l11-11-4-4L4 16Z"/><path d="m13.5 6.5 4 4"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    star: '<path d="M12 3.5 14.6 9l6 .8-4.4 4.2 1.1 6L12 17.2 6.7 20l1.1-6L3.4 9.8 9.4 9Z"/>',
  };
  function iconSvg(name) {
    return name
      ? '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
          (iconPaths[name] || iconPaths.open) +
          "</svg>"
      : "";
  }
  function summary() {
    const shared = sharedPage();
    const p = shared ? { page: shared, fraction: 0 } : state.progress,
      read = p ? cumulative[p.page - 1] + pageText[p.page - 1].words * p.fraction : 0;
    const percent = Math.round((read / Math.max(1, totalWords)) * 100);
    el("desk-progress").textContent = p
      ? "Página " + p.page + " de " + maxPage + " · " + percent + "% estimados"
      : "Sua leitura começa aqui.";
    el("desk-meter").value = percent;
    const ring = el("desk-ring"),
      ringLabel = el("desk-ring-label");
    if (ring) ring.style.setProperty("--p", percent);
    if (ringLabel) ringLabel.textContent = percent + "%";
    el("desk-time").textContent =
      "Cerca de " +
      Math.max(0, Math.ceil((totalWords - read) / 200)) +
      " min restantes a 200 palavras/min.";
    const clueCount = readClues().length;
    el("desk-visited").textContent =
      state.visited.length +
      " de " +
      maxPage +
      " páginas abertas neste navegador · " +
      state.notes.length +
      " anotação(ões)" +
      (totalClues ? " · " + clueCount + " de " + totalClues + " pistas" : "") +
      ".";
    el("desk-resume").textContent = p ? "Continuar da última página" : "Começar leitura";
    const notesTab = desk.querySelector('[data-desk-tab="notes"] .tab-label'),
      cluesTab = desk.querySelector('[data-desk-tab="clues"] .tab-label');
    if (notesTab)
      notesTab.textContent = state.notes.length ? "Anotações (" + state.notes.length + ")" : "Anotações";
    if (cluesTab) cluesTab.textContent = clueCount ? "Pistas (" + clueCount + ")" : "Pistas";
    syncFita();
  }
  function button(text, handler, iconName, className) {
    const b = document.createElement("button");
    b.type = "button";
    if (className) b.className = className;
    b.innerHTML = iconSvg(iconName) + "<span></span>";
    b.lastChild.textContent = text;
    b.addEventListener("click", handler);
    return b;
  }
  function card(title, body, iconName) {
    const li = document.createElement("article");
    li.className = "desk-card";
    const head = document.createElement("small");
    if (iconName)
      (head.innerHTML = iconSvg(iconName) + "<span></span>"), (head.lastChild.textContent = title);
    else head.textContent = title;
    const p = document.createElement("p");
    p.textContent = body;
    li.append(head, p);
    return li;
  }
  async function copyText(text, message = "Trecho copiado.") {
    try {
      await navigator.clipboard.writeText(text);
      status(message);
    } catch {
      status("Cópia automática indisponível. Selecione o texto a seguir: " + text);
    }
  }
  function pageLink(page) {
    const url = new URL("index.html", location.href);
    url.searchParams.set("pagina", String(page));
    url.searchParams.set("edicao", editionId);
    return url.href;
  }
  function saveNote(text, page) {
    reloadNotebook();
    if (state.notes.length >= 500) {
      status("Limite de 500 anotações. Exporte o caderno.");
      return false;
    }
    let id = 1;
    const ids = new Set(state.notes.map((n) => n.id));
    while (ids.has(id)) id++;
    state.notes.push({ id, page, anchor: anchorFor(page), text: text.slice(0, 2000) });
    const saved = persist();
    summary();
    status(saved ? "Anotação guardada neste navegador." : "Anotação guardada apenas nesta sessão.");
    return true;
  }
  function highlight(node, text, q) {
    const at = normalize(text).indexOf(q);
    if (at < 0) return;
    const mark = document.createElement("mark");
    mark.textContent = text.slice(at, at + q.length);
    node.replaceChildren(
      document.createTextNode(text.slice(0, at)),
      mark,
      document.createTextNode(text.slice(at + q.length)),
    );
  }
  function search(limit = 40) {
    const q = normalize(el("desk-query").value.trim());
    const results = el("desk-results");
    results.replaceChildren();
    if (q.length < 2) {
      el("desk-count").textContent = "Digite pelo menos duas letras.";
      return;
    }
    let matches = 0;
    pageText.forEach((p, i) => {
      if (!p.normalized.includes(q)) return;
      matches++;
      if (matches > limit) return;
      const para = p.paragraphs.find((t) => normalize(t).includes(q)) || p.text;
      const at = normalize(para).indexOf(q),
        start = Math.max(0, at - 65);
      const end = Math.max(start + 180, at + q.length + 70);
      const snippet = (start ? "…" : "") + para.slice(start, end) + (para.length > end ? "…" : "");
      const item = card("Página " + (i + 1) + " · " + p.chapter, snippet, "open");
      highlight(item.querySelector("p"), snippet, q);
      const actions = document.createElement("div");
      actions.className = "desk-actions";
      actions.append(
        button("Abrir página", () => go(i + 1), "open", "primary"),
        button(
          "Copiar trecho",
          () => copyText("“" + snippet + "” — Kauê Igor, " + edition.title + ", pág. " + (i + 1)),
          "copy",
        ),
        button("Guardar trecho", () => saveNote("“" + snippet + "”", i + 1), "save"),
        button("Copiar link", () => copyText(pageLink(i + 1), "Link da página copiado."), "link"),
      );
      item.append(actions);
      results.append(item);
    });
    el("desk-count").textContent = matches
      ? (matches === 1 ? "1 página encontrada" : matches + " páginas encontradas") +
        (matches > limit ? " · mostrando " + limit : "")
      : "Nenhuma página encontrada.";
    if (matches > limit) {
      const more = document.createElement("div");
      more.className = "desk-actions";
      more.append(
        button(
          "Ver mais resultados",
          () => {
            search(limit + 40);
            results.children[limit]?.querySelector("button")?.focus();
          },
          "open",
        ),
      );
      results.append(more);
    }
  }
  const filter = document.createElement("input");
  filter.type = "search";
  filter.id = "desk-note-filter";
  filter.placeholder = "Buscar nas anotações…";
  filter.setAttribute("aria-label", "Buscar nas anotações");
  filter.addEventListener("input", notes);
  const field = document.createElement("div");
  field.className = "desk-field";
  field.append(filter);
  const undo = document.createElement("div");
  undo.className = "desk-actions";
  el("desk-note-list").before(undo, field);
  function removeNote(n) {
    if (!confirm("Excluir esta anotação?")) return;
    reloadNotebook();
    if (!state.notes.includes(n)) {
      status("O caderno mudou em outra aba. Confira a anotação antes de excluir.");
      return;
    }
    const index = state.notes.indexOf(n);
    state.notes.splice(index, 1);
    if (editing === n.id) resetEdit();
    const saved = persist();
    notes();
    summary();
    status(saved ? "Anotação excluída." : "Anotação excluída apenas nesta sessão.");
    undo.replaceChildren(
      button(
        "Desfazer exclusão",
        () => {
          if (state.notes.length >= 500) {
            status("Limite de 500 anotações.");
            return;
          }
          const ids = new Set(state.notes.map((note) => note.id));
          let id = n.id;
          while (ids.has(id)) id = id === Number.MAX_SAFE_INTEGER ? 1 : id + 1;
          state.notes.splice(index, 0, { ...n, id });
          undo.replaceChildren();
          filter.value = "";
          const ok = persist();
          notes();
          summary();
          status(ok ? "Anotação recuperada." : "Anotação recuperada apenas nesta sessão.");
        },
        "save",
      ),
    );
  }
  function notes() {
    const list = el("desk-note-list");
    list.replaceChildren();
    if (!state.notes.length) {
      const p = document.createElement("p");
      p.textContent = "Nenhuma anotação guardada.";
      list.append(p);
      return;
    }
    const q = normalize(filter.value.trim());
    for (const n of [...state.notes].reverse()) {
      if (q && !normalize(n.text).includes(q)) continue;
      const item = card(
        n.page ? "Página " + n.page : "Anotação sem página nesta edição",
        n.text,
        "save",
      );
      const actions = document.createElement("div");
      actions.className = "desk-actions";
      if (validPage(n.page))
        actions.append(
          button("Abrir página", () => go(n.page), "open", "primary"),
          button("Copiar link", () => copyText(pageLink(n.page), "Link da página copiado."), "link"),
        );
      if (q) highlight(item.querySelector("p"), n.text, q);
      actions.append(
        button(
          "Editar",
          () => {
            const draft = el("desk-note");
            if (draft.value.trim() && draft.value !== n.text && !confirm("Substituir o rascunho atual?"))
              return;
            draft.value = n.text;
            editing = n.id;
            setSaveLabel("Salvar alteração");
            saveDraft();
            el("desk-note").focus();
          },
          "edit",
        ),
        button("Excluir", () => removeNote(n), "trash", "danger"),
      );
      item.append(actions);
      list.append(item);
    }
    if (!list.children.length) list.textContent = "Nenhuma anotação encontrada.";
  }
  let editing = null;
  let draftKey = storage.keys.draft;
  function setSaveLabel(text) {
    const label = el("desk-save")?.querySelector("span");
    if (label) label.textContent = text;
    else if (el("desk-save")) el("desk-save").textContent = text;
  }
  function saveDraft() {
    if (restoring) return;
    try {
      const text = el("desk-note").value.slice(0, 2000);
      if (!text && editing === null) localStorage.removeItem(draftKey);
      else localStorage.setItem(draftKey, JSON.stringify({ text, editing }));
    } catch {
      status("Não foi possível salvar o rascunho neste navegador.");
    }
  }
  function loadDraft() {
    try {
      const draft = JSON.parse(localStorage.getItem(draftKey));
      if (typeof draft?.text === "string") {
        el("desk-note").value = draft.text.slice(0, 2000);
        editing = state.notes.some((n) => n.id === draft.editing) ? draft.editing : null;
        if (editing !== null) setSaveLabel("Salvar alteração");
      }
    } catch { /* Preserve o caderno mesmo se o rascunho estiver ilegível. */ }
  }
  loadDraft();
  el("desk-note").addEventListener("input", saveDraft);
  // Input is synchronous. Replaying a draft on pagehide erased drafts in other tabs.
  function reloadNotebook() {
    if (restoring || !storageAvailable) return;
    try {
      const raw = localStorage.getItem(key);
      if (raw === snapshot) return;
      const next = raw ? validate(JSON.parse(raw)) : empty();
      const changed = JSON.stringify(next.notes) !== JSON.stringify(state.notes);
      const current = state.notes.find((n) => n.id === editing);
      if (
        current &&
        !next.notes.some((n) => n.id === editing && n.text === current.text && n.page === current.page)
      ) {
        editing = null;
        setSaveLabel("Guardar anotação");
        if (desk.open) status("A nota mudou em outra aba. Guarde este rascunho como nova anotação.");
      }
      state = next;
      snapshot = raw;
      clearTimeout(scrollTimer);
      pausedCapture = true;
      if (changed) undo.replaceChildren();
      if (desk.open) {
        summary();
        if (changed && !el("desk-notes").hidden) notes();
      }
    } catch {
      storageAvailable = false;
    }
  }
  addEventListener("storage", (e) => {
    if (e.key === key || e.key === null) reloadNotebook();
    if (desk.open && e.key === storage.keys.progress) summary();
  });
  addEventListener("pageshow", reloadNotebook);
  function resetEdit() {
    editing = null;
    el("desk-note").value = "";
    setSaveLabel("Guardar anotação");
    saveDraft();
  }
  function clues() {
    const found = [...new Set(readClues())].sort((a, b) => a - b);
    const list = el("desk-clue-list");
    list.replaceChildren();
    el("desk-clues-progress").textContent = totalClues
      ? found.length + " de " + totalClues + " pistas colecionadas"
      : "Pistas indisponíveis nesta edição.";
    const fill = el("desk-clues-fill");
    if (fill) fill.style.width = (totalClues ? Math.round((found.length / totalClues) * 100) : 0) + "%";
    el("desk-clues-clear").hidden = !found.length;
    if (!found.length) {
      const p = document.createElement("p");
      p.textContent = "Nenhuma pista ainda. Toque em uma lombada cinzenta da estante.";
      list.append(p);
      return;
    }
    for (const n of [...found].reverse()) {
      const item = card("Pista " + (n + 1), clueOf(n), "star");
      const actions = document.createElement("div");
      actions.className = "desk-actions";
      actions.append(
        button(
          "Copiar pista",
          () => copyText("“" + clueOf(n) + "” — Biblioteca de Kauê Igor", "Pista copiada."),
          "copy",
        ),
      );
      item.append(actions);
      list.append(item);
    }
  }
  function tab(name) {
    for (const b of desk.querySelectorAll("[data-desk-tab]"))
      b.setAttribute("aria-pressed", String(b.dataset.deskTab === name));
    for (const id of ["search", "notes", "clues", "data"]) el("desk-" + id).hidden = id !== name;
    if (name === "notes") notes();
    if (name === "search") search();
    if (name === "clues") clues();
  }
  const offlineStatus = el("desk-offline-status"),
    offlineSync = el("desk-offline-sync");
  function refreshOffline() {
    if (!offlineStatus || !offlineSync) return;
    const api = window.BibliotecaOffline;
    if (!api) {
      offlineStatus.textContent = "Este navegador não oferece leitura offline aqui.";
      offlineSync.hidden = true;
      return;
    }
    const s = api.state();
    offlineSync.hidden = false;
    if (s.offline)
      offlineStatus.textContent = s.ready
        ? "Sem conexão · a leitura offline está pronta."
        : "Sem conexão · abra o site uma vez com internet para preparar a leitura offline.";
    else if (s.caching) offlineStatus.textContent = "Preparando a leitura offline…";
    else if (s.update) offlineStatus.textContent = "Nova versão pronta para este navegador.";
    else
      offlineStatus.textContent = s.ready
        ? "Leitura offline pronta para este navegador."
        : "Leitura offline ainda não preparada.";
    offlineSync.textContent = s.update
      ? "Aplicar atualização"
      : s.ready
        ? "Verificar atualização"
        : "Preparar leitura offline";
    offlineSync.disabled = !!s.caching;
    offlineSync.onclick = () => {
      if (s.update) {
        api.applyUpdate();
        return;
      }
      offlineStatus.textContent = "Verificando a leitura offline…";
      api.prepare();
    };
  }
  document.addEventListener("biblioteca-offline", refreshOffline);
  function open() {
    if (desk.open) return;
    if (reader.open && (motion || opening || pointer)) return;
    if (menu.open) menu.close();
    deskBook.disabled = reader.open;
    capture(null, true, false);
    summary();
    tab(el("desk-note").value ? "notes" : "search");
    refreshOffline();
    status(storageAvailable ? "" : "Armazenamento indisponível. Exporte o caderno antes de sair.");
    desk.showModal();
    desk.scrollTop = 0;
  }
  el("desk-open").addEventListener("click", open);
  el("desk-from-reader").addEventListener("click", open);
  desk
    .querySelectorAll("[data-desk-tab]")
    .forEach((b) => b.addEventListener("click", () => tab(b.dataset.deskTab)));
  el("desk-query").addEventListener("input", () => search());
  el("desk-resume").addEventListener("click", () => {
    const p = sharedPage();
    go(p || state.progress?.page || 1, p ? 0 : state.progress?.fraction || 0);
  });
  el("desk-save").addEventListener("click", () => {
    const text = el("desk-note").value.trim();
    if (!text) {
      status("Escreva uma anotação primeiro.");
      return;
    }
    filter.value = "";
    reloadNotebook();
    const existing = state.notes.find((n) => n.id === editing);
    if (existing) existing.text = text;
    else {
      const page = currentPage() || state.progress?.page || 1;
      if (!saveNote(text, page)) return;
    }
    const saved = persist();
    if (saved) resetEdit();
    else if (!existing) {
      editing = state.notes.at(-1).id;
      setSaveLabel("Salvar alteração");
      saveDraft();
    }
    notes();
    summary();
    status(saved ? "Anotação guardada neste navegador." : "Anotação guardada apenas nesta sessão.");
  });
  function download(text, name, type) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    status("Cópia preparada.");
  }
  // 500 notas de 2.000 caracteres podem ultrapassar 2 MB em UTF-8.
  // A cópia completa ainda contém uma segunda camada de escape JSON.
  const copyLimit = 9_000_000;
  let backupKeys = Object.values(storage.keys);
  let importId = 0;
  desk.addEventListener("close", () => importId++);
  function startImport(keys) {
    const id = ++importId;
    const before = new Map(keys.map((k) => [k, localStorage.getItem(k)]));
    const text = el("desk-note").value;
    const notebook = JSON.stringify(state);
    return {
      before,
      check() {
        if (id !== importId || !desk.open || text !== el("desk-note").value || notebook !== JSON.stringify(state))
          throw Error("O caderno mudou durante a leitura da cópia.");
      },
    };
  }
  function cleanSettings(k, parsed) {
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
      throw Error("Preferências inválidas.");
    if (k === storage.keys.settings) {
      const sanitized = sanitizePreferences(parsed);
      for (const [name, value] of Object.entries(parsed)) {
        if (!Object.hasOwn(sanitized, name) || sanitized[name] !== value)
          throw Error("Preferências inválidas.");
      }
      return parsed;
    }
    const allowed = k === storage.keys.continuous
      ? ["theme", "size", "chapter", "offset", "paragraph"]
      : ["type", "tone", "quality", "reduce", "fx", "ambient", "ambientLevel"];
    const filtered = {};
    for (const name of allowed) {
      if (!Object.hasOwn(parsed, name)) continue;
      const value = parsed[name];
      if (!(value === null || typeof value === "boolean" || Number.isFinite(value) ||
          (typeof value === "string" && value.length <= 80)))
        throw Error("Preferências inválidas.");
      filtered[name] = value;
    }
    return filtered;
  }
  const deskBook = el("desk-book");
  deskBook.onchange = () => {
    const next = books.find((b) => b.id === deskBook.value);
    if (!selectBook(next)) deskBook.value = activeBook.id;
  };
  document.addEventListener("biblioteca-book", ({ detail: book }) => {
    if (book.code === editionId) return;
    importId++;
    clearTimeout(scrollTimer);
    pendingRestore = null;
    pausedCapture = false;
    storage = book.store;
    editionId = book.code;
    key = storage.keys.notebook;
    draftKey = storage.keys.draft;
    backupKeys = Object.values(storage.keys);
    maxPage = book.data.pages.length;
    ({ pageText, cumulative, totalWords } = indexFor(book.data));
    snapshot = null;
    state = empty();
    storageAvailable = true;
    editing = null;
    undo.replaceChildren();
    filter.value = el("desk-note").value = el("desk-query").value = "";
    el("desk-note-list").replaceChildren();
    el("desk-results").replaceChildren();
    setSaveLabel("Guardar anotação");
    reloadNotebook();
    loadDraft();
    if (desk.open) {
      summary();
      tab(el("desk-note").value ? "notes" : "search");
      status("");
    }
  });

  el("desk-backup").addEventListener("click", () => {
    try {
      const data = {};
      for (const k of backupKeys) {
        const value = localStorage.getItem(k);
        if (value !== null) data[k] = value;
      }
      if (data[storage.keys.settings] !== undefined)
        data[storage.keys.settings] = JSON.stringify(sanitizePreferences(storage.read(storage.keys.settings)));
      data[key] = JSON.stringify(state);
      data[draftKey] = JSON.stringify({ text: el("desk-note").value.slice(0, 2000), editing });
      download(
        JSON.stringify({ format: "biblioteca-backup", version: 1, data }, null, 2),
        "biblioteca-backup.json",
        "application/json",
      );
    } catch {
      status("Não foi possível preparar o backup completo.");
    }
  });
  el("desk-restore-all").addEventListener("change", async (e) => {
    const input = e.currentTarget,
      file = input.files?.[0];
    if (!file) return;
    try {
      const job = startImport(backupKeys);
      if (file.size > copyLimit) throw Error("Arquivo muito grande.");
      const backup = JSON.parse(await file.text());
      job.check();
      if (
        backup?.format !== "biblioteca-backup" ||
        backup.version !== 1 ||
        !backup.data ||
        typeof backup.data !== "object" ||
        Array.isArray(backup.data)
      )
        throw Error("Backup inválido.");
      const data = backup.data;
      for (const [k, v] of Object.entries(data)) {
        if (!backupKeys.includes(k) || typeof v !== "string") throw Error("Dados inválidos.");
        if (k === storage.keys.muted) {
          if (!["yes", "no"].includes(v)) throw Error("Áudio inválido.");
          continue;
        }
        const parsed = JSON.parse(v);
        if (k === draftKey) {
          if (typeof parsed?.text !== "string" || parsed.text.length > 2000 ||
              (parsed.editing != null && !Number.isSafeInteger(parsed.editing)))
            throw Error("Rascunho inválido.");
          data[k] = JSON.stringify({ text: parsed.text, editing: parsed.editing ?? null });
        }
        if (
          k === clueKey &&
          (!Array.isArray(parsed) ||
            parsed.length > totalClues ||
            parsed.some((n) => !Number.isInteger(n) || n < 0 || n >= totalClues))
        )
          throw Error("Pistas inválidas.");
        if (
          k === storage.keys.progress &&
          (!storage.validPosition(parsed) ||
            (parsed.page !== undefined && (parsed.edition !== editionId || !validPage(parsed.page))))
        )
          throw Error("Posição inválida.");
        if (k === storage.keys.bookmark && parsed !== 0 && !validPage(parsed))
          throw Error("Página da fita inválida.");
        if ([storage.keys.settings, storage.keys.legacySettings, storage.keys.continuous].includes(k))
          data[k] = JSON.stringify(cleanSettings(k, parsed));
        if (k === storage.keys.progress) {
          const { source, anchor, page, edition, updated } = parsed;
          data[k] = JSON.stringify({ source, anchor, page, edition, updated: Math.min(updated, Date.now()) });
        }
      }
      if (typeof data[key] !== "string") throw Error("Caderno ausente.");
      const imported = JSON.parse(data[key]);
      if (imported.edition !== editionId)
        throw Error("O livro da cópia não corresponde ao selecionado.");
      const clean = validate(imported);
      if (
        !confirm("Restaurar este caderno, a fita, o progresso, as pistas e os ajustes compartilhados?")
      )
        return;
      job.check();
      const after = new Map();
      for (const k of backupKeys) {
        if (k === key) after.set(k, JSON.stringify(clean));
        else if (Object.hasOwn(data, k)) after.set(k, data[k]);
        else if (k !== storage.keys.muted) after.set(k, null);
      }
      storage.replaceRecords(job.before, after);
      restoring = true;
      pausedCapture = true;
      clearTimeout(scrollTimer);
      location.reload();
    } catch (err) {
      status("Não foi possível restaurar: " + err.message);
    } finally {
      input.value = "";
    }
  });
  el("desk-export").addEventListener("click", () =>
    download(JSON.stringify(state, null, 2), "biblioteca-caderno.json", "application/json"),
  );
  el("desk-export-text").addEventListener("click", () =>
    download(
      "CADERNO DE LEITURA — " +
        edition.title +
        "\n\n" +
        state.notes
          .map((n) => (n.page ? "Página " + n.page : "Sem página") + "\n" + n.text)
          .join("\n\n"),
      "biblioteca-anotacoes.txt",
      "text/plain;charset=utf-8",
    ),
  );
  el("desk-import").addEventListener("change", async (e) => {
    const input = e.currentTarget,
      file = input.files?.[0];
    if (!file) return;
    try {
      const job = startImport([key, draftKey]);
      if (file.size > copyLimit) throw Error("Arquivo muito grande.");
      const parsed = JSON.parse(await file.text());
      job.check();
      if (parsed.edition !== editionId && books.some((b) => b.code === parsed.edition))
        throw Error("Selecione primeiro o livro da cópia.");
      const clean = validate(parsed);
      if (!confirm("Substituir o caderno e o rascunho atuais pela cópia?")) return;
      job.check();
      const serialized = JSON.stringify(clean);
      storage.replaceRecords(job.before, new Map([[key, serialized], [draftKey, null]]));
      snapshot = serialized;
      storageAvailable = true;
      clearTimeout(scrollTimer);
      pausedCapture = true;
      state = clean;
      undo.replaceChildren();
      filter.value = "";
      editing = null;
      el("desk-note").value = "";
      setSaveLabel("Guardar anotação");
      summary();
      notes();
      status("Cópia restaurada.");
    } catch (err) {
      status("Não foi possível restaurar: " + err.message);
    } finally {
      input.value = "";
    }
  });
  document.addEventListener("biblioteca-clues", () => {
    if (desk.open && !el("desk-clues").hidden) {
      clues();
      summary();
    }
  });
  el("desk-fita-toggle")?.addEventListener("click", () => {
    const saved = setBookmark(0);
    summary();
    status(saved ? "Fita removida da capa." : "Fita removida apenas nesta sessão.");
    document.dispatchEvent(new Event("biblioteca-clues"));
  });
  addEventListener("storage", (e) => {
    if (e.key === storage.keys.bookmark || e.key === null) {
      syncFita();
    }
  });
  el("desk-clues-clear").addEventListener("click", () => {
    if (!confirm("Limpar todas as pistas colecionadas?")) return;
    try {
      localStorage.removeItem(clueKey);
    } catch {
      status("Não foi possível apagar as pistas deste navegador.");
      return;
    }
    document.dispatchEvent(new Event("biblioteca-clues"));
    clues();
    summary();
    status("Pistas apagadas deste navegador.");
  });
  document.addEventListener(
    "biblioteca-ready",
    () => {
      const query = new URLSearchParams(location.search);
      const raw = query.get("pagina");
      if (!raw) return;
      const page = Number(raw);
      if (query.get("edicao") === editionId && validPage(page) && !reader.open) {
        openReader(page);
      } else if (!reader.open) {
        open();
        status(
          "Este link aponta para outra edição ou página inválida. Use a busca para encontrar o trecho.",
        );
      }
    },
    { once: true },
  );
  el("desk-clear").addEventListener("click", () => {
    if (!confirm("Apagar as notas, o rascunho e o progresso deste caderno?")) return;
    const blank = empty();
    try {
      const before = new Map([[key, snapshot], [draftKey, localStorage.getItem(draftKey)],
        [storage.keys.progress, localStorage.getItem(storage.keys.progress)]]);
      const serialized = JSON.stringify(blank);
      storage.replaceRecords(before, new Map([[key, serialized], [draftKey, null], [storage.keys.progress, null]]));
      snapshot = serialized;
      storageAvailable = true;
    } catch {
      status("Não foi possível apagar com segurança. Confira as outras abas e o armazenamento.");
      return;
    }
    clearTimeout(scrollTimer);
    pausedCapture = true;
    state = blank;
    undo.replaceChildren();
    filter.value = "";
    resetEdit();
    summary();
    notes();
    status("Caderno apagado.");
  });
})();
