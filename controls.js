const panel = $("#preferences"),
  options = $("#options");
const sections = [
  [
    "Leitura",
    [
      ["size", "Tamanho da letra", 80, 155, 5],
      ["line", "Entrelinhas", 115, 155, 5],
      ["font", "Tipografia", { book: "Literária", sans: "Moderna" }],
      ["paper", "Papel", { ivory: "Marfim", white: "Claro", dark: "Noturno" }],
      ["speed", "Duração da virada", 60, 150, 10],
      ["tap", "Virar com um toque"],
    ],
  ],
  [
    "Visual",
    [
      [
        "quality",
        "Qualidade gráfica",
        { auto: "Auto", low: "Baixa", medium: "Média", high: "Alta" },
      ],
      ["movement", "Animações"],
      ["particles", "Partículas de luz"],
      ["light", "Luz da janela"],
      ["shake", "Tremor da estante"],
      ["intro", "Mostrar abertura"],
      ["hints", "Dicas de leitura"],
      ["clock", "Relógio de Brasília"],
      ["seconds", "Mostrar segundos"],
    ],
  ],
  [
    "Áudio",
    [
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
  ],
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
sections.forEach(([title], i) => {
  const b = document.createElement("button");
  b.textContent = title;
  b.onclick = () => {
    section = i;
    renderControls();
    sound("click");
  };
  $("#sections").append(b);
});
function renderControls() {
  Array.from($("#sections").children).forEach((b, i) =>
    b.setAttribute("aria-pressed", i === section),
  );
  options.replaceChildren();
  if (section === 0)
    options.innerHTML =
      '<div class="preview"><span>Uma página para chamar de sua.</span></div>';
  if (section === 2)
    options.innerHTML =
      '<div class="trackInfo"><span class="wave"><i></i><i></i><i></i><i></i></span><div><small></small><strong></strong></div><button class="circle" id="master"></button></div>';
  for (const [key, label, range, max, step] of sections[section][1]) {
    const row = document.createElement("div");
    row.className = "setting";
    const title = document.createElement("label");
    title.htmlFor = "pref-" + key;
    title.textContent = label;
    row.append(title);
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
      };
      input.oninput = () => {
        refresh();
        save(key, +input.value);
      };
      refresh();
      row.append(value, input);
    } else if (range) {
      const group = document.createElement("div");
      group.className = "choices";
      title.removeAttribute("for");
      group.setAttribute("role", "group");
      group.setAttribute("aria-label", label);
      for (const [id, text] of Object.entries(range)) {
        const button = document.createElement("button");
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
      row.append(group);
    } else {
      const input = document.createElement("input");
      input.type = "checkbox";
      input.id = title.htmlFor;
      input.checked = prefs[key];
      input.onchange = () => {
        save(key, input.checked);
        sound("click");
      };
      row.append(input);
    }
    options.append(row);
  }
  if (section === 2) {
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
  const limited = compact.matches || navigator.deviceMemory <= 4;
  document.documentElement.dataset.quality =
    prefs.quality === "auto" ? (limited ? "low" : "medium") : prefs.quality;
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
    saved = BibliotecaStorage.merge(prefKey,{[k]:v});
  } catch { saved = false; }
  if(k==="paper"||k==="size"){try{const mapped=BibliotecaStorage.continuousPreferences(prefs);BibliotecaStorage.merge(BibliotecaStorage.keys.continuous,k==="paper"?{theme:mapped.theme}:{size:mapped.size});}catch{saved=false;}}
  apply();
  if (k === "tap" && reader.open) update();
  announceSave(saved);
}
addEventListener("storage",e=>{
  if(e.key!==prefKey)return;
  const current=BibliotecaStorage.read(prefKey);
  if(!current){Object.assign(prefs,defaults);}
  else {
    for(const k of Object.keys(defaults))if(typeof current[k]===typeof defaults[k])prefs[k]=current[k];
    if(!Number.isFinite(prefs.size))prefs.size=defaults.size;
    prefs.size=Math.max(80,Math.min(155,prefs.size));
    if(!["ivory","white","dark"].includes(prefs.paper))prefs.paper=defaults.paper;
  }
  apply();renderControls();announceSave(true);
});
motionMedia.addEventListener("change", apply);
$("#defaults").onclick = () => {
  Object.assign(prefs, defaults);
  let cleared = true;
  try {
    localStorage.removeItem(prefKey);
    localStorage.removeItem("biblioteca-preferences-v1");
  } catch { cleared = false; }
  try { BibliotecaStorage.merge(BibliotecaStorage.keys.continuous,BibliotecaStorage.continuousPreferences(defaults)); } catch { cleared = false; }
  apply();
  renderControls();
  if (reader.open) update();
  sound("mark");
  announceSave(cleared);
};
function refreshClock() {
  document.documentElement.dataset.period = {
    manha: "morning",
    tarde: "afternoon",
    noite: "night",
    madrugada: "early",
  }[period(+localTime().slice(0, 2))];
  const time = localTime(),
    short = prefs.seconds ? time : time.slice(0, 5);
  for (const node of document.querySelectorAll(".clock")) {
    node.dateTime = time;
    node.textContent = short;
    node.setAttribute("aria-label", short + ", horário de Brasília");
  }
  if ($("#master")) {
    const [label, title] = tracks[selectedTrack()];
    $(".trackInfo small").textContent = label + " · " + short;
    $(".trackInfo strong").textContent = title;
    const on = $("#sound").getAttribute("aria-pressed") === "true";
    const master = $("#master");
    if (master.getAttribute("aria-pressed") !== String(on)) {
      master.setAttribute("aria-pressed", on);
      master.innerHTML = icon(on ? "on" : "off");
      master.title = on ? "Silenciar tudo" : "Ativar som";
    }
    $("#master").setAttribute(
      "aria-label",
      on ? "Silenciar tudo" : "Ativar som",
    );
    const current = document.documentElement.dataset.playing;
    $(".wave").classList.toggle(
      "playing",
      on && prefs.music > 0 && current === selectedTrack(),
    );
    if (!on) $(".trackInfo small").textContent = "Som desligado";
    else if (!prefs.music) $(".trackInfo small").textContent = "Música em 0%";
    if (!sound.supported || current === "error")
      $(".trackInfo small").textContent = "Música indisponível";
  }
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
  } catch {} finally { clearTimeout(timeout); }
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
