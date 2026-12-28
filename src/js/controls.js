const panel = $("#preferences"),
  options = $("#options");
/* Configurações em cinco abas: Leitura, Visual, Atalhos, Sistema e Áudio. */
const tabIcons = {
  book: '<path d="M4 5.5c2.6-.9 5.4-.6 8 1 2.6-1.6 5.4-1.9 8-1V19c-2.6-.9-5.4-.6-8 1-2.6-1.6-5.4-1.9-8-1Z"/><path d="M12 6.5V20"/>',
  spark: '<path d="M12 3.5 13.9 9l5.6 2-5.6 2L12 18.5 10.1 13 4.5 11l5.6-2Z"/><path d="M18.5 16.5v3M17 18h3"/>',
  keys: '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6 10h.01M9.5 10h.01M13 10h.01M16.5 10h.01M8 14h8"/>',
  chip: '<rect x="6.5" y="6.5" width="11" height="11" rx="2.5"/><path d="M9.5 2.5v3M14.5 2.5v3M9.5 18.5v3M14.5 18.5v3M2.5 9.5h3M2.5 14.5h3M18.5 9.5h3M18.5 14.5h3"/>',
  sound: '<path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4Z"/><path d="M15.5 9q3 3 0 6M18.2 6.3q5 5.7 0 11.4"/>',
};
function tabIcon(name) {
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + tabIcons[name] + "</svg>";
}
const tabs = [
  {
    label: "Leitura",
    icon: "book",
    desc: "Tipografia, papel e ritmo das páginas. Vale para o livro e para a leitura contínua.",
    preview: "Uma página para chamar de sua.",
    controls: [
      ["size", "Tamanho da letra", 80, 155, 5],
      ["line", "Entrelinhas", 115, 155, 5],
      ["font", "Tipografia", { book: "Literária", sans: "Moderna" }],
      ["paper", "Papel", { ivory: "Marfim", white: "Claro", dark: "Noturno" }],
      ["speed", "Duração da virada", 60, 150, 10],
      ["tap", "Virar com um toque"],
    ],
  },
  {
    label: "Visual",
    icon: "spark",
    desc: "Luz, movimento e qualidade gráfica. O modo automático se adapta ao seu aparelho.",
    controls: [
      ["quality", "Qualidade gráfica", { auto: "Auto", low: "Baixa", medium: "Média", high: "Alta" }],
      ["movement", "Animações"],
      ["particles", "Partículas de luz"],
      ["light", "Luz da janela"],
      ["shake", "Tremor da estante"],
      ["intro", "Mostrar abertura"],
      ["hints", "Dicas de leitura"],
      ["clock", "Relógio de Brasília"],
      ["seconds", "Mostrar segundos"],
    ],
  },
  {
    label: "Atalhos",
    icon: "keys",
    desc: "Tudo o que acelera a leitura, no teclado e no toque.",
    shortcuts: [
      ["← →", "Virar a folha para trás ou para a frente"],
      ["M", "Marcar ou desmarcar a página atual"],
      ["F", "Entrar ou sair do modo foco"],
      ["I", "Abrir o índice de páginas"],
      ["Esc", "Voltar à estante ou fechar um painel"],
      ["Toque", "Virar a página tocando no lado direito ou esquerdo"],
      ["Arraste", "Puxar a folha com o dedo ou o mouse"],
    ],
  },
  {
    label: "Sistema",
    icon: "chip",
    desc: "O que o site detectou no seu aparelho e como fica a leitura sem internet.",
  },
  {
    label: "Áudio",
    icon: "sound",
    desc: "Trilha e efeitos. O som só começa depois que você ativar.",
    controls: [
      ["music", "Volume da música", 0, 100, 1],
      ["effects", "Volume dos efeitos", 0, 100, 1],
      [
        "track",
        "Trilha sonora",
        {
          auto: "Automática",
          ...Object.fromEntries(
            Object.entries(tracks).map(([k, [label]]) => [k, label]),
          ),
        },
      ],
    ],
  },
];
const gear =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="m10 2-.7 2.4-2 .9-2.4-1.1-2 3.5L5 9.5v4.8l-2.1 1.9 2 3.5 2.4-1 2 .9.7 2.4h4l.7-2.4 2-.9 2.4 1 2-3.5-2.1-1.9V9.5l2.1-1.8-2-3.5-2.4 1.1-2-.9L14 2Z"/><circle cx="12" cy="12" r="3.5"/></svg>';
let section = 0;
for (const btn of document.querySelectorAll(".gear")) {
  btn.innerHTML = gear;
  btn.onclick = () => {
    dismiss();
    if (reader.open && (pointer || opening || motion)) reset();
    sound("click");
    section = 0;
    renderControls();
    panel.showModal();
  };
}
$("#closePrefs").innerHTML = icon("close");
$("#closePrefs").onclick = $("#done").onclick = () => panel.close();
panel.onclose = () => sound("click");
panel.onclick = (e) => {
  if (e.target !== panel) return;
  const r = panel.getBoundingClientRect();
  if (
    e.clientX < r.left ||
    e.clientX > r.right ||
    e.clientY < r.top ||
    e.clientY > r.bottom
  )
    panel.close();
};
tabs.forEach((tab, i) => {
  const b = document.createElement("button");
  b.type = "button";
  b.dataset.tab = tab.label.toLowerCase();
  b.innerHTML = tabIcon(tab.icon) + "<span>" + tab.label + "</span>";
  b.onclick = () => {
    section = i;
    renderControls();
    sound("click");
  };
  $("#sections").append(b);
});
const prefOfflineStatus = () => $("#pref-offline-status"),
  prefOfflineButton = () => $("#pref-offline");
function refreshPrefOffline() {
  const statusNode = prefOfflineStatus(),
    buttonNode = prefOfflineButton();
  if (!statusNode || !buttonNode) return;
  const api = window.BibliotecaOffline;
  if (!api) {
    statusNode.textContent = "Este navegador não oferece leitura offline aqui.";
    buttonNode.hidden = true;
    return;
  }
  const s = api.state();
  buttonNode.hidden = false;
  if (s.offline)
    statusNode.textContent = s.ready
      ? "Sem conexão · a leitura offline está pronta."
      : "Sem conexão · abra o site uma vez com internet para preparar a leitura offline.";
  else if (s.caching) statusNode.textContent = "Preparando a leitura offline…";
  else if (s.update) statusNode.textContent = "Nova versão pronta para este navegador.";
  else
    statusNode.textContent = s.ready
      ? "Leitura offline pronta para este navegador."
      : "Leitura offline ainda não preparada.";
  buttonNode.textContent = s.update
    ? "Aplicar atualização"
    : s.ready
      ? "Verificar atualização"
      : "Preparar leitura offline";
  buttonNode.disabled = !!s.caching;
  buttonNode.onclick = () => {
    if (s.update) {
      api.applyUpdate();
      return;
    }
    statusNode.textContent = "Verificando a leitura offline…";
    api.prepare();
  };
}
document.addEventListener("biblioteca-offline", () => {
  if (panel.open) refreshPrefOffline();
});
function renderSystem() {
  const device = window.BibliotecaDevice || {
      cores: 0,
      memory: 0,
      connection: "não informada",
      saveData: false,
      slowNet: false,
      reduced: false,
      compact: false,
      tier: "medium",
      reasons: [],
      label: "Equilibrado",
    },
    quality = document.documentElement.dataset.quality || "medium";
  const rows = [
    ["Modo detectado", device.label],
    ["Qualidade em uso", { low: "Baixa", medium: "Média", high: "Alta" }[quality] || quality],
    ["Núcleos", device.cores ? String(device.cores) : "não informado"],
    ["Memória", device.memory ? device.memory + " GB" : "não informada"],
    ["Conexão", device.connection],
    ["Tela", device.compact ? "compacta" : "ampla"],
    ["Movimento", device.reduced ? "reduzido no sistema" : "normal"],
    ["Economia de dados", device.saveData ? "ligada" : "desligada"],
  ];
  const card = document.createElement("div");
  card.className = "device-card";
  card.innerHTML =
    "<small>APARELHO DETECTADO</small><strong>" +
    device.label +
    "</strong><dl>" +
    rows
      .map(
        ([k, v]) => "<div><dt>" + k + "</dt><dd>" + v + "</dd></div>",
      )
      .join("") +
    "</dl><p>" +
    (device.reasons.length
      ? "Modo leve ativado por: " + device.reasons.join(", ") + "."
      : "O site escolheu sozinho a qualidade mais leve que conserva o visual.") +
    "</p>";
  options.append(card);
  const offline = document.createElement("div");
  offline.className = "desk-offline pref-offline";
  offline.innerHTML =
    '<p id="pref-offline-status" role="status">Leitura offline: verificando…</p><button type="button" id="pref-offline">Preparar leitura offline</button>';
  options.append(offline);
  refreshPrefOffline();
  const note = document.createElement("p");
  note.className = "detail";
  note.textContent =
    "Para mudar a qualidade à mão, abra a aba Visual. No modo automático, aparelhos fracos recebem a qualidade baixa e desligam as luzes e os filtros pesados.";
  options.append(note);
}
function renderKeys() {
  const list = document.createElement("ul");
  list.className = "shortcut-list";
  for (const [key, text] of tabs[section].shortcuts) {
    const item = document.createElement("li");
    item.innerHTML =
      "<kbd>" + key + "</kbd><span>" + text + "</span>";
    list.append(item);
  }
  options.append(list);
}
function renderControls() {
  Array.from($("#sections").children).forEach((b, i) => {
    b.setAttribute("aria-pressed", i === section);
    if (i === section) b.setAttribute("aria-current", "true");
    else b.removeAttribute("aria-current");
  });
  const tab = tabs[section];
  options.replaceChildren();
  const head = document.createElement("div");
  head.className = "pref-panel-head";
  head.innerHTML =
    '<span class="pref-panel-icon">' +
    tabIcon(tab.icon) +
    "</span><div><h3>" +
    tab.label +
    "</h3><p>" +
    tab.desc +
    "</p></div>";
  options.append(head);
  if (tab.preview) {
    const preview = document.createElement("div");
    preview.className = "preview";
    preview.innerHTML = '<span></span>';
    preview.firstChild.textContent = tab.preview;
    options.append(preview);
  }
  if (tab.label === "Áudio") {
    const info = document.createElement("div");
    info.className = "trackInfo";
    info.innerHTML =
      '<span class="wave"><i></i><i></i><i></i><i></i></span><div><small></small><strong></strong></div><button class="circle" id="master"></button>';
    options.append(info);
  }
  if (tab.shortcuts) renderKeys();
  if (tab.label === "Sistema") renderSystem();
  for (const [key, label, range, max, step] of tab.controls || []) {
    const row = document.createElement("div");
    row.className = "setting";
    row.dataset.preference = key;
    const title = document.createElement("label");
    title.htmlFor = "pref-" + key;
    title.textContent = label;
    if (typeof range === "number") {
      row.classList.add("range");
      const value = document.createElement("span"),
        input = document.createElement("input");
      input.type = "range";
      input.id = title.htmlFor;
      input.min = range;
      input.max = max;
      input.step = step;
      input.value = prefs[key];
      const refresh = () => {
        value.textContent = input.value + "%";
        input.setAttribute("aria-valuetext", value.textContent);
        input.style.setProperty("--fill", ((input.value - range) / (max - range)) * 100 + "%");
      };
      input.oninput = () => {
        refresh();
        save(key, +input.value);
      };
      refresh();
      row.append(title, value, input);
    } else if (range) {
      const group = document.createElement("div");
      group.className = "choices";
      title.removeAttribute("for");
      group.setAttribute("role", "group");
      group.setAttribute("aria-label", label);
      for (const [id, text] of Object.entries(range)) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = text;
        button.setAttribute("aria-pressed", prefs[key] === id);
        button.onclick = () => {
          for (const b of group.children)
            b.setAttribute("aria-pressed", b === button);
          save(key, id);
          sound("click");
        };
        group.append(button);
      }
      row.append(title, group);
    } else {
      const input = document.createElement("input");
      input.type = "checkbox";
      input.id = title.htmlFor;
      input.checked = prefs[key];
      input.onchange = () => {
        save(key, input.checked);
        sound("click");
      };
      const track = document.createElement("span");
      track.className = "switch";
      track.setAttribute("aria-hidden", "true");
      row.append(title, input, track);
    }
    options.append(row);
  }
  if (tab.label === "Áudio") {
    const note = document.createElement("p");
    note.className = "detail";
    note.textContent =
      "No automático, a música muda à meia-noite, às 6h, às 12h e às 18h pelo horário de Brasília.";
    options.append(note);
    $("#master").disabled = !sound.supported;
    $("#master").onclick = sound.toggle;
  }
  options.scrollTop = 0;
  refreshClock();
}
const compact = matchMedia("(max-width: 600px), (max-height: 500px)");
function applyQuality() {
  const device = window.BibliotecaDevice || { tier: "medium" };
  let auto = "medium";
  if (compact.matches || device.tier === "low") auto = "low";
  else if (device.tier === "high") auto = "high";
  document.documentElement.dataset.quality =
    prefs.quality === "auto" ? auto : prefs.quality;
}
compact.addEventListener("change", applyQuality);
function apply() {
  const root = document.documentElement;
  for (const k of ["font", "paper", "hints", "clock", "movement", "particles", "light"])
    root.dataset[k] = prefs[k];
  applyQuality();
  root.style.setProperty("--sizeFactor", prefs.size / 100);
  root.style.setProperty("--spacing", prefs.line / 100);
  root.dataset.motion = prefs.movement ? "auto" : "reduced";
  reader.dispatchEvent(new Event("reading-settings"));
  refreshClock();
  sound.mix();
}
const prefStatus = $("#pref-status");
let prefStatusTimer = 0;
function announceSave(ok = true) {
  if (!prefStatus) return;
  prefStatus.textContent = ok ? "Salvo neste navegador" : "Não foi possível salvar";
  prefStatus.dataset.state = ok ? "ok" : "error";
  prefStatus.classList.remove("show");
  void prefStatus.offsetWidth;
  prefStatus.classList.add("show");
  clearTimeout(prefStatusTimer);
  prefStatusTimer = setTimeout(() => prefStatus.classList.remove("show"), 1900);
}
function save(k, v) {
  prefs[k] = v;
  let saved = true;
  try {
    // Persist all migrated values when creating the modern settings record.
    saved = window.BibliotecaStorage.merge(prefKey, window.BibliotecaStorage.read(prefKey) ? { [k]: v } : prefs);
  } catch {
    saved = false;
  }
  if (k === "paper" || k === "size") {
    try {
      const mapped = window.BibliotecaStorage.continuousPreferences(prefs);
      saved = window.BibliotecaStorage.merge(
        window.BibliotecaStorage.keys.continuous,
        k === "paper" ? { theme: mapped.theme } : { size: mapped.size },
      ) && saved;
    } catch {
      saved = false;
    }
  }
  apply();
  if (k === "tap" && reader.open) update();
  announceSave(saved);
}
addEventListener("storage", (e) => {
  if (e.key !== prefKey && e.key !== null && e.key !== window.BibliotecaStorage.keys.legacySettings) return;
  Object.assign(prefs, loadPreferences());
  apply();
  if (panel.open) renderControls();
  announceSave(true);
});
motionMedia.addEventListener("change", apply);
$("#defaults").onclick = () => {
  Object.assign(prefs, defaults);
  let cleared = true;
  try {
    localStorage.removeItem(prefKey);
    localStorage.removeItem("biblioteca-preferences-v1");
  } catch {
    cleared = false;
  }
  try {
    cleared = window.BibliotecaStorage.merge(
      window.BibliotecaStorage.keys.continuous,
      window.BibliotecaStorage.continuousPreferences(defaults),
    ) && cleared;
  } catch {
    cleared = false;
  }
  apply();
  renderControls();
  if (reader.open) update();
  sound("mark");
  announceSave(cleared);
};
const periods = { manha: "morning", tarde: "afternoon", noite: "night", madrugada: "early" };
function refreshClock() {
  const time = localTime();
  const slot = period(Number(time.slice(0, 2)));
  const root = document.documentElement;
  if (root.dataset.period !== periods[slot]) root.dataset.period = periods[slot];
  const short = prefs.seconds ? time : time.slice(0, 5);
  for (const node of document.querySelectorAll(".clock")) {
    if (node.textContent === short && node.hasAttribute("aria-label")) continue;
    node.dateTime = short;
    node.textContent = short;
    node.setAttribute("aria-label", short + ", horário de Brasília");
  }
  const master = $("#master");
  if (!master) return;
  const track = prefs.track === "auto" ? slot : prefs.track;
  const [label, title] = tracks[track];
  const on = $("#sound").getAttribute("aria-pressed") === "true";
  if (master.getAttribute("aria-pressed") !== String(on) || !master.hasAttribute("aria-label")) {
    master.setAttribute("aria-pressed", on);
    master.innerHTML = icon(on ? "on" : "off");
    master.title = on ? "Silenciar tudo" : "Ativar som";
    master.setAttribute("aria-label", master.title);
  }
  const current = root.dataset.playing;
  $(".wave").classList.toggle("playing", on && prefs.music > 0 && current === track);
  let caption = label + " · " + short;
  if (!sound.supported || current === "error") caption = "Música indisponível";
  else if (!on) caption = "Som desligado";
  else if (!prefs.music) caption = "Música em 0%";
  const info = $(".trackInfo small");
  const name = $(".trackInfo strong");
  if (info.textContent !== caption) info.textContent = caption;
  if (name.textContent !== title) name.textContent = title;
}
document.addEventListener("audio-state", refreshClock);
let clockTimer;
function tick() {
  clearTimeout(clockTimer);
  if (document.hidden) return;
  refreshClock();
  sound.mix();
  clockTimer = setTimeout(tick, 1010 - ((Date.now() + offset) % 1000));
}
// Use the same-origin HTTP date when available. Re-read the local clock on every tick.
let checked = 0;
async function sync() {
  if (!/^https?:$/.test(location.protocol) || Date.now() - checked < 60000)
    return;
  checked = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    const response = await fetch("index.html?clock=" + checked, {
      signal: controller.signal,
      method: "HEAD",
      cache: "no-store",
    });
    const stamp = Date.parse(response.headers.get("date")),
      age = Number(response.headers.get("age") || 0);
    const now = Date.now();
    if (
      response.ok &&
      Number.isFinite(stamp) &&
      age < 2 &&
      now - checked < 3000
    ) {
      offset = stamp + 500 + age * 1000 - (now + checked) / 2;
      tick();
    }
  } catch {} finally {
    clearTimeout(timeout);
  }
}
document.addEventListener("visibilitychange", () => {
  tick();
  if (!document.hidden) sync();
});
window.addEventListener("pageshow", () => {
  tick();
  sync();
});
setInterval(() => {
  if (!document.hidden) sync();
}, 900000);
apply();
tick();
