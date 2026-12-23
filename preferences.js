const defaults = {
  size: 100,
  line: 135,
  font: "book",
  paper: "ivory",
  speed: 100,
  tap: true,
  quality: "medium",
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
const prefKey = "biblioteca-settings-v1";
const prefs = { ...defaults };
try {
  let saved = JSON.parse(localStorage.getItem(prefKey));
  const old =
    !saved && JSON.parse(localStorage.getItem("biblioteca-preferences-v1"));
  if (!saved && old)
    saved = {
      size: old.type,
      paper: { light: "white", dark: "dark" }[old.tone],
      quality: old.quality,
      movement: !old.reduce,
      effects: old.fx,
      music: old.ambient ? old.ambientLevel : 0,
    };
  for (const key of Object.keys(defaults))
    if (typeof saved?.[key] === typeof defaults[key]) prefs[key] = saved[key];
} catch {}
const tracks = {
  manha: ["Manhã", "Primeira luz"],
  tarde: ["Tarde", "Janelas abertas"],
  noite: ["Noite", "Depois da chuva"],
  madrugada: ["Madrugada", "Casa adormecida"],
};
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
