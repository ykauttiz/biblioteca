const defaults = {
  size: 100,
  line: 135,
  font: "book",
  paper: "ivory",
  speed: 100,
  tap: true,
  quality: "auto",
  particles: true,
  light: true,
  movement: true,
  clock: true,
  seconds: false,
  hints: true,
  shake: true,
  music: 32,
  effects: 68,
  track: "auto",
  intro: true,
};
/* Detecção automática do aparelho: decide o modo econômico sem perguntar nada. */
const BibliotecaDevice = (() => {
  const nav = typeof navigator === "undefined" ? {} : navigator;
  const cores = Number(nav.hardwareConcurrency) || 0;
  const memory = Number(nav.deviceMemory) || 0;
  const connection = nav.connection || nav.mozConnection || nav.webkitConnection || null;
  const saveData = !!connection?.saveData;
  const effectiveType = connection?.effectiveType || "";
  const slowNet = ["slow-2g", "2g"].includes(effectiveType);
  const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const compact = typeof matchMedia === "function" && matchMedia("(max-width: 600px), (max-height: 500px)").matches;
  const reasons = [];
  if (reduced) reasons.push("movimento reduzido ativado no sistema");
  if (saveData) reasons.push("economia de dados ligada");
  if (slowNet) reasons.push("conexão lenta (" + effectiveType + ")");
  if (memory && memory <= 2) reasons.push("pouca memória (" + memory + " GB)");
  if (cores && cores <= 2) reasons.push("poucos núcleos (" + cores + ")");
  let tier = "high";
  if (reduced || saveData || slowNet || (memory && memory <= 2) || (cores && cores <= 2)) tier = "low";
  else if (compact || (memory && memory <= 4) || (cores && cores <= 4)) tier = "medium";
  return Object.freeze({
    cores,
    memory,
    connection: effectiveType || (connection ? "online" : "não informada"),
    saveData,
    slowNet,
    reduced,
    compact,
    tier,
    reasons,
    label: { low: "Modo leve", medium: "Equilibrado", high: "Completo" }[tier],
  });
})();
if (typeof window !== "undefined") window.BibliotecaDevice = BibliotecaDevice;
const prefKey = "biblioteca-settings-v1";
const tracks = {
  manha: ["Manhã", "Primeira luz"],
  tarde: ["Tarde", "Janelas abertas"],
  noite: ["Noite", "Depois da chuva"],
  madrugada: ["Madrugada", "Casa adormecida"],
};
function sanitizePreferences(input) {
  const prefs = { ...defaults };
  for (const key of Object.keys(defaults))
    if (typeof input?.[key] === typeof defaults[key]) prefs[key] = input[key];
  for (const [k, min, max] of [
    ["size", 80, 155],
    ["speed", 60, 150],
    ["music", 0, 100],
    ["effects", 0, 100],
    ["line", 115, 155],
  ])
    prefs[k] = Number.isFinite(prefs[k]) ? Math.min(max, Math.max(min, prefs[k])) : defaults[k];
  for (const [k, values] of Object.entries({
    track: ["auto", ...Object.keys(tracks)],
    paper: ["ivory", "white", "dark"],
    quality: ["auto", "low", "medium", "high"],
    font: ["sans", "book"],
  }))
    if (!values.includes(prefs[k])) prefs[k] = defaults[k];
  return prefs;
}
function loadPreferences(){
  try {
    const saved = JSON.parse(localStorage.getItem(prefKey));
    if (saved) return sanitizePreferences(saved);
    const old = JSON.parse(localStorage.getItem("biblioteca-preferences-v1"));
    if (old) return sanitizePreferences({
      size: old.type,
      paper: { light: "white", dark: "dark" }[old.tone],
      quality: old.quality,
      movement: !old.reduce,
      effects: old.fx,
      music: old.ambient ? old.ambientLevel : 0,
    });
  } catch { /* Se os ajustes estiverem ilegíveis, use os padrões. */ }
  return { ...defaults };
}
const prefs = loadPreferences();
const brasilia = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});
let offset = 0;
function localTime() {
  return brasilia.format(new Date(Date.now() + offset));
}
function period(hour) {
  return ["madrugada", "manha", "tarde", "noite"][Math.floor(hour / 6)];
}
function selectedTrack() {
  return tracks[prefs.track] ? prefs.track : period(+localTime().slice(0, 2));
}
