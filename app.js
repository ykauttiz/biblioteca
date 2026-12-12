const $ = (s) => document.querySelector(s);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const reader = $("#reader"),
  volume = $("#volume"),
  main = $("main");
const icons = {
  off: "M11 4 5 9H2v6h3l6 5z M16 9l6 6m0-6-6 6",
  on: "M11 4 5 9H2v6h3l6 5z M15 8q4 4 0 8 M18 5q7 7 0 14",
  expand: "M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6",
  close: "M5 5l14 14M5 19 19 5",
  next: "M9 5l7 7-7 7",
  prev: "M15 5l-7 7 7 7",
  mark: "M6 3h12v18l-6-4-6 4z",
};
function icon(name) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.6"><path d="' +
    icons[name] +
    '"/></svg>'
  );
}
for (const id of ["expand", "mark", "next", "prev"])
  $("#" + id).innerHTML = icon(id);
$(".back").insertAdjacentHTML("afterbegin", icon("prev"));
$(".close").innerHTML = icon("close");
$("#sound").innerHTML = icon("off");
const birds =
  '<img class="bird" draggable="false" alt="" src="assets/andorinha.svg"><img class="bird pair" draggable="false" alt="" src="assets/andorinha.svg">';
const cover =
  "<em>Sobre o<i>amor</i></em>" + birds + "<small>Kauê Igor</small>";
$(".cover").innerHTML = cover;
const sample = [
  ["Sobre o amor", "Kauê Igor · Título provisório"],
  [
    "Antes de começar",
    "Estas páginas são uma demonstração do leitor. O texto do livro ainda não foi publicado.",
  ],
  [
    "Uma pergunta",
    "Em que pequeno gesto você percebe que alguém se importa com você?",
  ],
  [
    "Uma pausa",
    "Pense em uma pessoa que faz você se sentir em casa. Qual lembrança veio primeiro?",
  ],
  [
    "Para guardar",
    "Se pudesse escrever uma carta a essa pessoa hoje, qual seria a primeira frase?",
  ],
  [
    "Em breve",
    "A prévia termina aqui. Quando o livro estiver pronto, você poderá lê-lo nesta estante.",
  ],
];
const pages = $("#pages");
const content = [
  '<div class="cover">' + cover + "</div>",
  ...sample.map(
    ([title, body], i) =>
      "<article><small>Prévia · Teste</small><h2>" +
      title +
      "</h2><p>" +
      body +
      "</p><b>" +
      (i + 1) +
      "</b></article>",
  ),
  '<div class="cover"><em>Fim da<i>prévia</i></em>' +
    birds +
    "<small>Kauê Igor</small></div>",
];
for (let i = 0; i < 24; i++) {
  const star = document.createElement("b"),
    r = Math.random,
    size = r() * 1.4 + 1;
  star.style.cssText =
    "left:" +
    r() * 100 +
    "%;top:" +
    (r() * 55 + 12) +
    "%;height:" +
    size +
    "px;width:" +
    size +
    "px;animation-delay:-" +
    r() * 14 +
    "s;animation-duration:" +
    (5 + r() * 10) +
    "s";
  $("#stars").append(star);
}
volume.onpointermove = (e) => {
  const box = volume.getBoundingClientRect();
  volume.style.setProperty(
    "--y",
    ((e.clientX - box.left) / box.width - 0.5) * 30 + "deg",
  );
  volume.style.setProperty(
    "--x",
    (0.5 - (e.clientY - box.top) / box.height) * 19 + "deg",
  );
};
$("#about").onclick = () => $("#author").showModal();
$(".close").onclick = () => $("#author").close();
$("#author").onclick = (e) => {
  if (
    e.target === $("#author") &&
    (e.clientX < e.target.offsetLeft ||
      e.clientX > e.target.offsetLeft + e.target.offsetWidth)
  )
    e.target.close();
};
$("#expand").hidden = !document.fullscreenEnabled;
$("#expand").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    $("#expand").hidden = true;
  }
};
document.onfullscreenchange = () =>
  $("#expand").setAttribute(
    "aria-label",
    document.fullscreenElement ? "Sair da tela cheia" : "Tela cheia",
  );
$("#about").addEventListener("click", () => sound("click"));
$("#author").onclose = () => sound("click");
let bookmark = 0;
const stage = $("#stage");
const key = "biblioteca-amor-teste-v1";
try {
  bookmark = Number(localStorage.getItem(key)) || 0;
} catch {}
if (!Number.isInteger(bookmark) || bookmark < 1 || bookmark > sample.length)
  bookmark = 0;
// Only the settled spread is authoritative. Moving faces are disposable.
const last = content.length - 1;
const wide = matchMedia(
  "(min-width: 760px) and (min-height: 540px) and (min-aspect-ratio: 1/1)",
);
let position = 0,
  focusPage = 1,
  opening = false,
  motion = null,
  pointer = null,
  pending = null,
  flight = null;
function spread(n) {
  return wide.matches && n > 0 && n < last && n % 2 === 0 ? n - 1 : n;
}
function destination(forward) {
  return spread(
    Math.max(
      0,
      Math.min(
        last,
        position + (forward ? (wide.matches && position > 0 ? 2 : 1) : -1),
      ),
    ),
  );
}
function pair(n) {
  return wide.matches
    ? n === 0
      ? [null, 0]
      : n === last
        ? [last, null]
        : [n, n + 1]
    : [n];
}
function face(n, side) {
  if (n == null) return;
  const node = document.createElement("div");
  node.className =
    "face " + side + (n === 0 || n === last ? " board" : " paper");
  node.dataset.page = n;
  node.innerHTML = content[n];
  pages.append(node);
  return node;
}
function draw(n) {
  pages.replaceChildren();
  pair(n).forEach((p, i) =>
    face(p, wide.matches && i === 0 ? "--left" : "--right"),
  );
}
function update() {
  const indices = pair(position).filter((n) => n !== null);
  const marked = bookmark > 0 && indices.includes(bookmark);
  $("#prev").disabled = opening || position === 0;
  $("#next").disabled = opening || position === last;
  $("output").textContent =
    position === 0
      ? "Capa"
      : position === last
        ? "Fim"
        : indices.join(" – ") + " / " + sample.length;
  $("#mark").disabled = opening || position === 0 || position === last;
  $("#mark").setAttribute("aria-pressed", marked);
  $("#mark").setAttribute(
    "aria-label",
    marked ? "Remover marcador" : "Marcar página",
  );
  $("#hint").textContent = "Deslize pela borda ou use as setas";
}
$("#mark").onclick = () => {
  if (motion || opening) return;
  bookmark = pair(position).includes(bookmark) ? 0 : position;
  sound("mark");
  update();
  try {
    localStorage.setItem(key, bookmark);
    $("#hint").textContent = bookmark
      ? "Página marcada · Você volta aqui ao reabrir"
      : "Marcador removido";
  } catch {
    $("#hint").textContent = "Marcador válido só nesta sessão";
  }
};
function begin(target) {
  const forward = target > position;
  let outgoing, incoming;
  pages.replaceChildren();
  if (wide.matches) {
    const [l, r] = pair(position),
      [nl, nr] = pair(target);
    face(forward ? l : nl, "--left");
    face(forward ? nr : r, "--right");
    outgoing = face(forward ? r : l, forward ? "--right" : "--left");
    incoming = face(forward ? nl : nr, forward ? "--left" : "--right");
  } else {
    face(forward ? target : position, "--right");
    const sheet = face(forward ? position : target, "--right");
    if (forward) outgoing = sheet;
    else incoming = sheet;
  }
  const rigid = [position, target].some((n) => n === 0 || n === last);
  motion = {
    target,
    forward,
    outgoing,
    incoming,
    rigid,
    progress: 0,
    frame: 0,
  };
  pages.setAttribute("aria-busy", "true");
  paint(0);
  sound("leaf");
}
function paint(t) {
  const m = motion;
  m.progress = t;
  const bend = m.rigid ? 0 : Math.sin(Math.PI * t) * 4;
  const angle = wide.matches ? 180 : 95;
  const sign = m.forward ? -1 : 1;
  for (const [node, degree] of [
    [m.outgoing, sign * t * angle],
    [m.incoming, -sign * (1 - t) * angle],
  ]) {
    if (!node) continue;
    node.style.zIndex = 3;
    node.style.transform =
      "rotateY(" +
      degree +
      "deg) skewY(" +
      (degree < 0 ? bend : -bend) +
      "deg)";
    node.style.setProperty("--shade", Math.sin(Math.PI * t) * 0.52);
  }
}
function finish(commit) {
  if (!motion) return;
  cancelAnimationFrame(motion.frame);
  if (commit) position = focusPage = motion.target;
  motion = null;
  pages.removeAttribute("aria-busy");
  draw(position);
  update();
  const next = pending;
  pending = null;
  if (next !== null) turn(next);
}
function settle(commit) {
  const current = motion,
    from = current.progress,
    to = commit ? 1 : 0;
  if (reduced || Math.abs(to - from) < 0.001) {
    finish(commit);
    return;
  }
  const duration = (current.rigid ? 740 : 620) * Math.abs(to - from);
  const start = performance.now();
  function animate(now) {
    if (motion !== current) return;
    const t = Math.min(1, Math.max(0, (now - start) / duration));
    paint(from + (to - from) * (t * t * (3 - 2 * t)));
    if (t < 1) current.frame = requestAnimationFrame(animate);
    else finish(commit);
  }
  current.frame = requestAnimationFrame(animate);
}
function turn(forward) {
  if (!reader.open || opening || pointer) return;
  if (motion) {
    pending = forward;
    return;
  }
  const target = destination(forward);
  if (target === position) return;
  begin(target);
  settle(true);
}
// Capture only a real page edge. Never turn on a tap, vertical scroll or cancelled gesture.
pages.onpointerdown = (e) => {
  if (opening || motion || pointer || !e.isPrimary || e.button !== 0) return;
  const page = e.target.closest(".face");
  if (!page) return;
  const box = page.getBoundingClientRect(),
    fraction = (e.clientX - box.left) / box.width;
  const forward = fraction > 0.7;
  if (!forward && fraction > 0.3) return;
  if (wide.matches && page.classList.contains("--right") !== forward) return;
  if (destination(forward) === position) return;
  pointer = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    width: box.width,
    forward,
  };
  pages.setPointerCapture(e.pointerId);
};
pages.onpointermove = (e) => {
  if (e.pointerId !== pointer?.id) return;
  const delta = (pointer.x - e.clientX) * (pointer.forward ? 1 : -1);
  if (!motion) {
    if (Math.abs(e.clientY - pointer.y) > Math.max(delta, 9)) {
      pointer = null;
      return;
    }
    if (delta < 9) return;
    begin(destination(pointer.forward));
  }
  if (!reduced)
    paint(
      Math.max(
        0,
        Math.min(0.96, delta / pointer.width / (wide.matches ? 1.6 : 1)),
      ),
    );
};
function release(e) {
  if (pointer?.id !== e.pointerId) return;
  const p = pointer;
  pointer = null;
  const dx = (p.x - e.clientX) * (p.forward ? 1 : -1);
  const commit =
    e.type === "pointerup" &&
    dx > Math.max(22, p.width * 0.15) &&
    dx > Math.abs(p.y - e.clientY);
  if (motion) settle(commit);
  else if (commit) turn(p.forward);
}
pages.onpointerup =
  pages.onpointercancel =
  pages.onlostpointercapture =
    release;
$("#prev").onclick = () => turn(false);
$("#next").onclick = () => turn(true);
reader.onkeydown = (e) => {
  if (["ArrowRight", "ArrowLeft"].includes(e.key)) {
    e.preventDefault();
    if (!e.repeat) turn(e.key === "ArrowRight");
  }
};
function stop() {
  pending = null;
  pointer = null;
  if (motion) finish(false);
  if (flight) {
    flight.onfinish = null;
    flight.cancel();
  }
  flight = null;
  opening = false;
}
function reset() {
  if (!reader.open) return;
  const desired = opening ? bookmark || 1 : focusPage;
  stop();
  focusPage = desired;
  position = spread(desired);
  draw(position);
  update();
}
wide.addEventListener("change", reset);
window.addEventListener("blur", () => {
  if (pointer) reset();
});
$(".back").onclick = () => reader.close();
reader.onclose = () => {
  if (reader.open) return;
  stop();
  pages.replaceChildren();
  sound("place");
  volume.style.visibility = "";
  if (!reduced)
    volume.animate(
      [
        { transform: "translateY(-16%) scale(1.24) rotateY(16deg)" },
        { transform: "none" },
      ],
      { duration: 460, easing: "ease-out" },
    );
  volume.focus({ preventScroll: true });
};
function openReader() {
  if (reader.open || opening) return;
  dismiss();
  stop();
  opening = true;
  sound("take");
  volume.getAnimations().forEach((a) => a.cancel());
  const from = volume.getBoundingClientRect();
  reader.showModal();
  position = focusPage = 0;
  draw(0);
  update();
  const box = pages.firstElementChild.getBoundingClientRect();
  volume.style.visibility = "hidden";
  const dx = from.x + from.width / 2 - box.x - box.width / 2;
  const dy = from.y + from.height / 2 - box.y - box.height / 2;
  function reveal() {
    if (!reader.open) return;
    flight = null;
    opening = false;
    begin(spread(bookmark || 1));
    settle(true);
  }
  if (reduced) {
    reveal();
    return;
  }
  pages.firstElementChild.style.transformOrigin = "center";
  flight = pages.firstElementChild.animate(
    [
      {
        transform:
          "translate(" +
          dx +
          "px," +
          dy +
          "px) scale(" +
          from.width / box.width +
          ") rotateY(-8deg)",
      },
      { transform: "translateY(-3%) rotateY(-17deg) scale(1.05)", offset: 0.7 },
      { transform: "none" },
    ],
    { duration: 690, easing: "cubic-bezier(.23,.64,.2,1)" },
  );
  flight.onfinish = reveal;
}
volume.onclick = openReader;
// A featured intro and a neutral collection intro share the same loading gate.
const loader = $("#loader");
if (
  loader.dataset.theme === "collection" ||
  new URLSearchParams(location.search).get("abertura") === "acervo"
) {
  loader.classList.add("collection");
  $(".question").innerHTML = "Qual será <i>a próxima história?</i>";
  $(".reveal").innerHTML =
    '<div class="intro-books">' + "<b></b>".repeat(9) + "</div>";
}
async function prepare() {
  const skipped = new Promise((resolve) => {
    $("#skip").onclick = resolve;
  });
  const started = performance.now();
  const assets = Promise.allSettled(
    ["andorinha.svg", "fio.svg", "cloth.svg", "marca.svg"].map((file) => {
      const image = new Image();
      image.src = "assets/" + file;
      return image.decode();
    }),
  );
  const ready = Promise.allSettled([
    assets,
    document.fonts.ready,
    document.fonts.load("italic 48px Book"),
    document.fonts.load("14px Sans"),
  ]);
  const sampleFrame = () =>
    new Promise((resolve) => requestAnimationFrame(resolve));
  await Promise.race([
    sampleFrame().then(sampleFrame),
    new Promise((r) => setTimeout(r, 250)),
  ]);
  const slow = performance.now() - started > 100;
  const seconds = 5 + Math.floor(Math.random() * 3) + Number(slow);
  loader.style.setProperty("--time", seconds + "s");
  loader.classList.add("running");
  let timer;
  const countdown = new Promise((resolve) => {
    const end = performance.now() + seconds * 1000;
    function tick() {
      const left = Math.ceil((end - performance.now()) / 1000);
      $("#loader strong").textContent = String(Math.max(0, left)).padStart(
        2,
        "0",
      );
      if (left <= 0) resolve();
    }

    tick();
    timer = setInterval(tick, 90);
    if (reduced) resolve();
  });
  await Promise.race([countdown, skipped]);
  clearInterval(timer);
  $("#loader strong").textContent = "…";
  await ready;
  loader.inert = true;
  loader.style.opacity = 0;
  main.inert = false;
  main.classList.add("ready");
  setTimeout(() => loader.remove(), reduced ? 0 : 550);
}
prepare();
