(() => {
  const root = document.documentElement;
  const key = "biblioteca-preferences-v1";
  const defaults = Object.freeze({ type:100, tone:"warm", quality:"auto", reduce:false, ambient:false, ambientLevel:35, fx:70 });
  const $p = s => document.querySelector(s);
  const panel = $p("#preferences");
  const form = $p("#prefs-form");
  const clock = $p("#brasilia");
  const status = $p("#prefs-status");
  const keys = { type:"#type-size", tone:"#paper-tone", quality:"#quality", reduce:"#quiet-motion", ambient:"#ambient", ambientLevel:"#ambient-level", fx:"#fx-level" };
  const limit = (v, lo, hi, fallback) => typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback;
  function sanitize(v) {
    v = v && typeof v === "object" ? v : {};
    return {
      type:limit(v.type, 90, 155, defaults.type),
      tone:["warm","light","dark"].includes(v.tone) ? v.tone : defaults.tone,
      quality:["auto","low","medium","high"].includes(v.quality) ? v.quality : defaults.quality,
      reduce:v.reduce === true,
      ambient:v.ambient === true,
      ambientLevel:limit(v.ambientLevel,0,100,defaults.ambientLevel),
      fx:limit(v.fx,0,100,defaults.fx),
    };
  }
  if (!sound.supported) {
    for (const id of ["ambient", "ambientLevel", "fx"]) $p(keys[id]).disabled = true;
  }
  let prefs = { ...defaults };
  try { prefs = sanitize(JSON.parse(localStorage.getItem(key))); } catch {}
  const fmt = new Intl.DateTimeFormat("pt-BR", { timeZone:"America/Sao_Paulo", hour:"2-digit", minute:"2-digit", hourCycle:"h23" });
  const small = matchMedia("(max-width: 600px), (max-height: 500px)");
  let lastPeriod;
  function updateClock() {
    const time = fmt.format(new Date());
    clock.textContent = time;
    clock.dateTime = time;
    clock.setAttribute("aria-label", time + ", horário de Brasília");
    clock.title = "Horário de Brasília";
    const hour = Number(time.split(":")[0]);
    const period = hour < 5 ? "early" : hour < 12 ? "morning" : hour < 18 ? "afternoon" : "night";
    if (period !== lastPeriod) {
      lastPeriod = period;
      root.dataset.period = period;
      sound.settings(prefs, period);
    }
  }
  function apply() {
    root.style.setProperty("--reader-scale", prefs.type / 100);
    root.dataset.paper = prefs.tone;
    root.dataset.quality = prefs.quality === "auto" ? (small.matches || (navigator.deviceMemory && navigator.deviceMemory <= 4) ? "low" : "medium") : prefs.quality;
    root.dataset.motion = prefs.reduce ? "reduced" : "auto";
    $p("#type-value").textContent = prefs.type + "%";
    for (const [id, selector] of Object.entries(keys)) {
      const el = $p(selector);
      if (el.type === "checkbox") el.checked = prefs[id];
      else if (el.value !== String(prefs[id])) el.value = prefs[id];
    }
    sound.settings(prefs, lastPeriod);
    reader.dispatchEvent(new Event("reading-settings"));
  }
  function save() {
    try { localStorage.setItem(key, JSON.stringify(prefs)); } catch { status.textContent = "Ajustes válidos só nesta visita."; }
  }
  for (const button of document.querySelectorAll(".preferences")) {
    button.innerHTML = icon("settings");
    button.onclick = () => {
      status.textContent = sound.supported ? "" : "Áudio indisponível neste navegador.";
      panel.showModal();
    };
  }
  $p(".prefs-close").innerHTML = icon("close");
  form.onsubmit = e => e.preventDefault();
  form.addEventListener("input", e => {
    const id = Object.keys(keys).find(key => e.target.matches(keys[key]));
    if (!id) return;
    status.textContent = "";
    prefs = sanitize({ ...prefs, [id]:e.target.type === "checkbox" ? e.target.checked : e.target.type === "range" ? e.target.valueAsNumber : e.target.value });
    apply();
    save();
    if (id === "ambient" && prefs.ambient) sound.allow();
  });
  $p("#prefs-reset").onclick = () => {
    prefs = { ...defaults };
    status.textContent = "Padrões restaurados.";
    apply();
    save();
  };
  small.addEventListener("change", apply);
  let clockTimer;
  function scheduleClock() {
    clearTimeout(clockTimer);
    if (document.hidden) return;
    updateClock();
    // Wake just after the next minute boundary instead of drifting with an interval.
    clockTimer = setTimeout(scheduleClock, 60000 - Date.now() % 60000 + 30);
  }
  document.addEventListener("visibilitychange", scheduleClock);
  scheduleClock();
  apply();
})();
