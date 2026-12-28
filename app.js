const $ = (s) => document.querySelector(s);
const motionMedia = matchMedia("(prefers-reduced-motion: reduce)");
function reducedMotion() {
  return motionMedia.matches || document.documentElement.dataset.motion === "reduced";
}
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
  focus: "M2 12Q12 -3 22 12Q12 27 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  shrink:"M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6",
  restart: "M4 6v5h5 M4.5 10a8 8 0 1 1 2.8 8.4",
};
function icon(name) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.6"><path d="' +
    icons[name] +
    '"/></svg>'
  );
}
for (const id of ["mark", "next", "prev"])
  $("#" + id).innerHTML = icon(id);
$("#focus-toggle").innerHTML = icon("focus");
$("#restart").innerHTML = icon("restart");
$(".back").insertAdjacentHTML("afterbegin", icon("prev"));
$(".close").innerHTML = icon("close");

const cover = '<small>Kauê Igor</small><em>O lado<i>das setas</i></em><span class="genre">ROMANCE</span>';
$(".cover").innerHTML = cover;
const coverRibbon = document.createElement("span");
coverRibbon.className = "cover-ribbon";
coverRibbon.setAttribute("aria-hidden", "true");
volume.append(coverRibbon);
const pages = $("#pages");
const leaves = edition.pages;
const content = [
  '<div class="cover">' + cover + "</div>",
  ...leaves.map(([label, body], i) =>
    '<article tabindex="0" aria-label="Página ' + (i+1) + '"><small>' + (body.startsWith("<h2>") ? "Capítulo " + label.split(" · ")[0] : label) + '</small><div>' +
    body + '</div><b>' + (i+1) + '</b></article><span aria-hidden="true" class="margin-line"></span>'),
  '<div class="cover reverse-cover"><div>Uma cidade cabe inteira num computador. Quanto espaço é preciso para deixar alguém partir?</div><span class="autograph">Kauê Igor</span></div>',
];
// A cancelled turn must also keep the position within a long page.
const offsets = new Map();
function rememberScroll() {
  for (const el of pages.querySelectorAll(".face article"))
    offsets.set(Number(el.parentElement.dataset.page), el.scrollTop);
}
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
  if (reducedMotion() || e.pointerType !== "mouse") return;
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
volume.addEventListener("pointerleave", () => {
  volume.style.removeProperty("--x");
  volume.style.removeProperty("--y");
});
$("#signature").onclick = $("#author-name").onclick = () => {
  dismiss();
  sound("click");
  $("#author").showModal();
};
$("#expand").addEventListener("click", () => sound("click"));
$(".close").onclick = () => $("#author").close();
$("#author").onclick = (e) => {
  if (e.target !== $("#author")) return;
  const bounds = e.target.getBoundingClientRect();
  if (e.clientX < bounds.left || e.clientX > bounds.right || e.clientY < bounds.top || e.clientY > bounds.bottom) e.target.close();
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
function syncFullscreen() {
  const active = !!document.fullscreenElement;
  const button = $("#expand");
  button.title = active ? "Sair da tela cheia" : "Tela cheia";
  button.setAttribute("aria-label", button.title);
  button.innerHTML = icon(active ? "shrink" : "expand");
}
document.addEventListener("fullscreenchange", syncFullscreen);
syncFullscreen();

$("#author").onclose = () => sound("click");
let bookmark = 0;
const stage = $("#stage");
// Page numbers changed in the final edition. Do not silently reuse an old folio.
const key = "biblioteca-setas-ampliada-v1";
try {
  bookmark = Number(localStorage.getItem(key)) || 0;
} catch {}
if (!Number.isInteger(bookmark) || bookmark < 1 || bookmark > leaves.length)
  bookmark = 0;
volume.classList.toggle("marked", bookmark > 0);
/* A fita da capa desce de novo sempre que o livro é pego ou a marca muda. */
function replayRibbon() {
  volume.classList.remove("ribbon-drop");
  void volume.offsetWidth;
  if (bookmark > 0) volume.classList.add("ribbon-drop");
}
/* Uma única fonte para a fita: leitor, caderno e leitura contínua usam esta função. */
function setBookmark(value) {
  let next = Number(value) || 0;
  if (!Number.isInteger(next) || next < 1 || next > leaves.length) next = 0;
  bookmark = next;
  try {
    if (bookmark) localStorage.setItem(key, bookmark);
    else localStorage.removeItem(key);
  } catch {}
  if (reader.open) update();
  else {
    volume.classList.toggle("marked", bookmark > 0);
    syncCallToAction();
    replayRibbon();
  }
  return bookmark;
}
addEventListener("storage", (event) => {
  if (event.key !== key) return;
  let next = Number(event.newValue) || 0;
  if (!Number.isInteger(next) || next < 1 || next > leaves.length) next = 0;
  if (next === bookmark) return;
  bookmark = next;
  volume.classList.toggle("marked", bookmark > 0);
  if (reader.open) update();
  else {
    syncCallToAction();
    replayRibbon();
  }
});
/* O rótulo do convite é sempre o mesmo; a fita indica onde a leitura recomeça. */
function syncCallToAction() {
  const button = $("#feature-read");
  if (!button) return;
  const label = button.querySelector(".cta-label");
  const text = "Começar a leitura";
  if (label && label.textContent !== text) label.textContent = text;
  button.setAttribute("aria-label", bookmark > 0 ? text + " · página " + bookmark : text);
}
syncCallToAction();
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
  flight = null,
  coverFlip = null;
let readerClean = true;
let openingTarget = 1;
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
  syncRibbon(node);
  pages.append(node);
  const article = node.querySelector("article");
  if (article) {
    if (offsets.has(n)) article.scrollTop=offsets.get(n);
    const track = () => {
      const progress = article.scrollTop / Math.max(1,article.scrollHeight-article.clientHeight);
      node.style.setProperty("--within", Math.min(100,progress*100)+"%");
    };
    article.onscroll = () => {
      track();
      if (!motion && !opening && reader.open && pair(position).includes(n)) { focusPage=n; document.dispatchEvent(new Event("biblioteca-scroll")); }
    };
    track();
  }
  return node;
}
function draw(n) {
  pages.replaceChildren();
  pair(n).forEach((p, i) =>
    face(p, wide.matches && i === 0 ? "--left" : "--right"),
  );
}
const focusToggle = $("#focus-toggle");
let focusTimer = 0;
function wakeChrome() {
  clearTimeout(focusTimer);
  reader.classList.remove("quiet");
  if (reader.classList.contains("focused")) {
    focusTimer = setTimeout(() => {
      if (reader.open && reader.classList.contains("focused")) reader.classList.add("quiet");
    }, 3300);
  }
}
function setFocusMode(active) {
  reader.classList.toggle("focused", active);
  focusToggle.title = active ? "Sair do modo foco" : "Modo foco";
  focusToggle.setAttribute("aria-pressed", String(active));
  wakeChrome();
}
focusToggle.onclick = () => {
  setFocusMode(focusToggle.getAttribute("aria-pressed") !== "true");
  sound("click");
};
reader.addEventListener("pointermove", e => {
  if (e.pointerType === "mouse" && !e.target.closest("#pages")) wakeChrome();
});
reader.addEventListener("pointerdown", e => {
  if (!e.target.closest("#pages")) wakeChrome();
});
reader.addEventListener("focusin", wakeChrome);
reader.addEventListener("keydown", wakeChrome);
reader.addEventListener("cancel", e => {
  if (reader.classList.contains("focused")) {
    e.preventDefault();
    setFocusMode(false);
  } else {
    e.preventDefault();
    closeReader();
  }
});
function syncRibbon(sheet) {
  const faces = sheet ? [sheet] : pages.querySelectorAll(".face");
  for (const node of faces) {
    const marked = bookmark > 0 && Number(node.dataset.page) === bookmark;
    let ribbon = node.querySelector(".page-ribbon");
    if (marked && !ribbon) {
      ribbon = document.createElement("span");
      ribbon.className = "page-ribbon";
      ribbon.setAttribute("aria-hidden", "true");
      node.append(ribbon);
    } else if (!marked) ribbon?.remove();
  }
}
function update() {
  const indices = pair(position).filter((n) => n !== null);
  const marked = bookmark > 0 && indices.includes(bookmark);
  $("#index-open").disabled = opening;
  const progress = position === last ? 1 : Math.max(...indices) / leaves.length;
  $("#index-open").style.setProperty("--read", (progress * 100) + "%");
  $("#prev").disabled = opening || position === 0;
  $("#next").disabled = opening || position === last;
  $("output").textContent =
    position === 0
      ? "Capa"
      : position === last
        ? "Fim"
        : indices.join(" – ") + " / " + leaves.length;
  $("#index-open").setAttribute("aria-label","Abrir índice de páginas · " + $("output").textContent);
  $("#mark").disabled = opening || position === 0 || position === last;
  $("#mark").setAttribute("aria-pressed", marked);
  $("#mark").setAttribute(
    "aria-label",
    marked ? "Remover marcador" : "Marcar página",
  );
  $("#mark").title = $("#mark").getAttribute("aria-label");
  $("#restart").hidden = bookmark === 0 || position === 0;
  $("#restart").disabled = opening;
  volume.classList.toggle("marked", bookmark > 0);
  syncCallToAction();
  syncRibbon();
  $("#hint").textContent = coarsePointer.matches
    ? "Puxe a folha para virar · Toque no número para abrir o índice"
    : "Setas ou arraste viram a folha · M marca · F foca · I abre o índice";
  document.dispatchEvent(new Event("biblioteca-position"));
}
$("#mark").onclick = () => {
  if (motion || pointer || opening) return;
  // Só desmarca quando a fita está exatamente na página em foco.
  const visible = pair(position).filter((n) => n !== null);
  const target = visible.includes(focusPage) ? focusPage : visible[0];
  bookmark = bookmark === target ? 0 : target;
  sound(bookmark ? "mark" : "click");
  update();
  replayRibbon();
  try {
    localStorage.setItem(key, bookmark);
    $("#hint").textContent = bookmark
      ? "Página marcada · Você volta aqui ao reabrir"
      : "Marcador removido";
  } catch {
    $("#hint").textContent = "Marcador válido só nesta sessão";
  }
};
$("#restart").onclick = () => {
  if (opening || pointer || motion || position === 0) return;
  offsets.clear();
  position = focusPage = 0;
  draw(0);
  update();
  $("#next").focus({ preventScroll: true });
  $("#hint").textContent = "Capa · Seu marcador foi mantido";
  sound("place");
};
const menu = $("#page-index");
$("#dedication").textContent=edition.dedication;
$("#notice").textContent=edition.notice;
function jumpTo(page) {
  if (!Number.isInteger(page) || page<1 || page>leaves.length) return;
  if (menu.open) menu.close();
  if (!reader.open || opening || pointer || motion) return;
  const target = spread(page);
  if (target === position) {
    focusPage = page;
    pages.querySelector('[data-page="'+page+'"] article')?.scrollTo(0,0);
    update();
  } else {
    begin(target,page);
    settle(true);
  }
  sound("click");
}
$("#folio").max=leaves.length;
$("#total").textContent="de "+leaves.length;
$("#jump").onsubmit = event => {
  event.preventDefault();
  jumpTo($("#folio").valueAsNumber);
};
$("#index-open").onclick = () => {
  if (opening || pointer || motion) return;
  const entries=[...edition.chapters];
  if (bookmark) entries.unshift([bookmark,"Minha fita"]);
  const links=entries.map(([page,title],i)=>{
    const link=document.createElement("button");
    link.type="button";
    link.style.setProperty("--i", i);
    link.textContent=String(page).padStart(2,"0")+"   "+title;
    if (leaves[focusPage-1]?.[0]===title) link.setAttribute("aria-current","page");
    link.onclick=()=>jumpTo(page);
    return link;
  });
  $("#folio").value=Math.min(leaves.length,Math.max(1,focusPage));
  $("#index-links").replaceChildren(...links);
  menu.showModal();
  menu.scrollTop=0;
  sound("click");
};

function begin(target, requestedPage = target, fromShelf = false) {
  rememberScroll();
  const forward = target > position;
  const rigid = [position, target].some(n => n === 0 || n === last);
  let outgoing, incoming;
  pages.replaceChildren();
  if (rigid) {
    // A cover is a rigid board, not a curled paper leaf. Crossfade whole
    // spreads so both book ends work on a phone and on a double spread.
    const make = (n, layer) => pair(n).map((p, i) => {
      const el = face(p, wide.matches && i === 0 ? "--left" : "--right");
      if (el) {
        el.classList.add(layer);
        el.setAttribute("aria-hidden", "true");
        el.inert = true;
      }
      return el;
    }).filter(Boolean);
    const previousFaces = make(position, "rigid-from");
    const nextFaces = make(target, "rigid-to");
    motion = {target, requestedPage, fromShelf, forward, rigid, previousFaces,
      nextFaces, progress: 0, frame: 0, curl: null};
    $("#index-open").disabled = $("#mark").disabled = $("#restart").disabled = true;
    pages.setAttribute("aria-busy", "true");
    paint(0);
    sound("hinge");
    return;
  }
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
  motion = {
    target,
    requestedPage,
    fromShelf,
    forward,
    outgoing,
    incoming,
    rigid,
    progress: 0,
    frame: 0,
    curl:null
  };
  if (!rigid && !reducedMotion()) motion.curl=createFold(motion,wide.matches);
  $("#index-open").disabled = $("#mark").disabled = $("#restart").disabled = true;
  pages.setAttribute("aria-busy", "true");
  paint(0);
  sound(rigid ? "hinge" : "lift");
}
function paint(t) {
  const m = motion;
  if (!m) return;
  if (m.rigid) {
    const progress = Math.max(0, Math.min(1, t));
    m.progress = progress;
    for (const el of m.previousFaces) el.style.opacity = String(1 - progress);
    for (const el of m.nextFaces) el.style.opacity = String(progress);
    return;
  }
  if (!m.rigid && !m.swept && t >= 0.34) {
    m.swept = true;
    sound("sweep");
  }
  m.progress = t;
  if (m.curl) return m.curl(t);
  const angle = wide.matches ? 180 : 95;
  const sign = m.forward ? -1 : 1;
  for (const [node, degree] of [
    [m.outgoing, sign * t * angle],
    [m.incoming, -sign * (1 - t) * angle],
  ]) {
    if (!node) continue;
    node.style.zIndex = 3;
    node.style.transform = "rotateY("+degree+"deg)";
    node.style.setProperty("--shade", Math.sin(Math.PI * t) * 0.55);

  }
}
let turnTimer = 0;
function finish(commit) {
  if (!motion) return;
  cancelAnimationFrame(motion.frame);
  if (commit) {
    offsets.clear();
    position = motion.target;
    focusPage = motion.requestedPage;
    sound(motion.rigid ? "place" : "land");
  }
  motion = null;
  pages.removeAttribute("aria-busy");
  draw(position);
  if (commit) {
    // Entry of the settled page is tied to a real turn, never to idle redraws.
    pages.classList.remove("turned");
    void pages.offsetWidth;
    pages.classList.add("turned");
    clearTimeout(turnTimer);
    turnTimer = setTimeout(() => pages.classList.remove("turned"), 540);
  }
  update();
  const next = pending;
  pending = null;
  if (next !== null) turn(next);
}
function settle(commit) {
  const current = motion,
    from = current.progress,
    to = commit ? 1 : 0;
  if (reducedMotion() || Math.abs(to - from) < 0.001) {
    finish(commit);
    return;
  }
  // Smooth a short release without stretching a nearly finished drag.
  const distance = Math.abs(to - from);
  const duration = Math.max(1, (current.rigid ? (current.fromShelf ? 400 : 710) : 560) * prefs.speed / 100 * Math.sqrt(distance));
  const start = performance.now();
  function animate(now) {
    if (motion !== current) return;
    const t = Math.min(1, Math.max(0, (now - start) / duration));
    // A dragged page already has momentum. A tap must first lift the paper.
    const phase = from > 0 ? 1 - (1 - t) ** 3 : t * t * (3 - 2 * t);
    paint(from + (to - from) * phase);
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
// A tap uses the visible page. For one-page layouts the drag direction wins over the starting side.
pages.onpointerdown = (e) => {
  if (opening || motion || pointer || !e.isPrimary || e.button !== 0) return;
  const page = e.target.closest(".face");
  if (!page || !reader.open) return;
  const article = e.target.closest("article");
  if (article && article.scrollHeight > article.clientHeight + 1 && e.target === article && e.clientX >= article.getBoundingClientRect().right - 12) return;
  const box = page.getBoundingClientRect();
  const forward =
    position === 0
      ? true
      : position === last
        ? false
        : wide.matches
          ? page.classList.contains("--right")
          : e.clientX >= box.left + box.width / 2;
  pointer = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    width: box.width,
    height: box.height,
    forward,
    started: performance.now(),
  };
  try { pages.setPointerCapture(e.pointerId); } catch { pointer = null; }
};
pages.onpointermove = (e) => {
  if (pointer?.id !== e.pointerId) return;
  const dx = pointer.x - e.clientX,
    dy = pointer.y - e.clientY;
  if (!motion) {
    if (Math.abs(dy) > Math.max(9, Math.abs(dx))) {
      pointer = null;
      if (pages.hasPointerCapture(e.pointerId)) pages.releasePointerCapture(e.pointerId);
      return;
    }
    if (Math.abs(dx) < 8) return;
    if (!wide.matches && position > 0 && position < last) pointer.forward = dx > 0;
    if (
      (dx > 0) !== pointer.forward ||
      destination(pointer.forward) === position
    ) {
      pointer = null;
      if (pages.hasPointerCapture(e.pointerId)) pages.releasePointerCapture(e.pointerId);
      return;
    }
    begin(destination(pointer.forward));
  }
  const distance = dx * (pointer.forward ? 1 : -1);
  if (!reducedMotion()) {
    motion.slant = Math.max(-1, Math.min(1, (dy / pointer.height) * 4));
    paint(
      Math.max(
        0,
        Math.min(0.98, distance / pointer.width / (wide.matches ? 1.45 : 0.92)),
      ),
    );
  }
};
function release(e) {
  if (pointer?.id !== e.pointerId) return;
  const p = pointer;
  pointer = null;
  const dx = p.x - e.clientX,
    dy = p.y - e.clientY;
  const released = e.type === "pointerup";
  const tap = Math.hypot(dx, dy) < 8 && performance.now() - p.started < 550;
  if (!motion && !wide.matches && !tap && position > 0 && position < last) p.forward = dx > 0;
  const travel = dx * (p.forward ? 1 : -1);
  const speed = travel / Math.max(1, performance.now() - p.started);
  const commit =
    released &&
    Math.abs(dx) > Math.abs(dy) &&
    (travel >= p.width * 0.30 || (travel >= Math.max(24, p.width * 0.16) && speed >= 0.48));
  if (motion) settle(commit);
  else if (released && ((tap && prefs.tap) || commit)) turn(p.forward);
}
pages.onpointerup =
  pages.onpointercancel =
  pages.onlostpointercapture =
    release;
$("#prev").onclick = () => turn(false);
$("#next").onclick = () => turn(true);
const coarsePointer = matchMedia("(pointer: coarse)");
reader.onkeydown = (e) => {
  if (document.querySelector("#desk")?.open || menu.open || document.querySelector("#preferences")?.open) return;
  if (e.target.closest("input,select,textarea")) return;
  if (["ArrowRight", "ArrowLeft"].includes(e.key)) {
    e.preventDefault();
    if (!e.repeat) turn(e.key === "ArrowRight");
    return;
  }
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const shortcut = e.key.toLowerCase();
  if (shortcut === "m") { e.preventDefault(); $("#mark").click(); }
  else if (shortcut === "f") { e.preventDefault(); $("#focus-toggle").click(); }
  else if (shortcut === "i") { e.preventDefault(); $("#index-open").click(); }
};
function stop() {
  pending = null;
  const activePointer = pointer;
  pointer = null;
  if (activePointer && pages.hasPointerCapture(activePointer.id)) {
    pages.releasePointerCapture(activePointer.id);
  }
  // Do not call finish(): that redraws and dispatches a queued turn.
  // The caller either draws a new settled spread or empties the dialog.
  if (motion) cancelAnimationFrame(motion.frame);
  motion = null;
  pages.removeAttribute("aria-busy");
  if (flight) {
    flight.onfinish = null;
    flight.cancel();
  }
  flight = null;
  if (coverFlip) {
    coverFlip.onfinish = null;
    coverFlip.cancel();
  }
  coverFlip = null;
  opening = false;
  reader.classList.remove("opening-book");
}
function reset() {
  if (!reader.open) return;
  if (!motion) rememberScroll();
  const desired = opening ? openingTarget : motion?.fromShelf ? motion.requestedPage : position === 0 || position === last ? position : focusPage;
  stop();
  focusPage = desired;
  position = spread(desired);
  draw(position);
  update();
}
wide.addEventListener("change", reset);
function interruptGesture() {
  if (pointer || motion || opening) reset();
}
window.addEventListener("blur", interruptGesture);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) interruptGesture();
});
let stageSize;
const observeStage = new ResizeObserver(([entry]) => {
  const { width, height } = entry.contentRect;
  if (!width || !height) { stageSize = null; return; }
  const next = [Math.round(width), Math.round(height)].join("×");
  if (stageSize && next !== stageSize && (motion || pointer || opening)) reset();
  stageSize = next;
});
observeStage.observe(stage);
function refreshMotionPreference() {
  if (reader.open && reducedMotion() && (motion || opening || pointer)) reset();
}
motionMedia.addEventListener("change", refreshMotionPreference);
reader.addEventListener("reading-settings", refreshMotionPreference);
function cleanupClosedReader() {
  if (reader.open || readerClean) return;
  readerClean = true;
  stop();
  offsets.clear();
  if (menu.open) menu.close();
  setFocusMode(false);
  clearTimeout(focusTimer);
  pages.replaceChildren();
  position = 0;
  focusPage = 1;
  volume.style.visibility = "";
  volume.style.removeProperty("--x");
  volume.style.removeProperty("--y");
  // Let the shelf keep its own natural pose. The ribbon drops again when marked.
  sound("place");
  replayRibbon();
  volume.focus({preventScroll: true});
}
function closeReader() {
  if (!reader.open) return;
  document.dispatchEvent(new Event("biblioteca-closing"));
  stop();
  reader.close();
  cleanupClosedReader();
}
$(".back").onclick = closeReader;
reader.onclose = cleanupClosedReader;
function openReader(requestedPage) {
  if (reader.open || opening) return;
  dismiss();
  stop();
  openingTarget = Number.isInteger(requestedPage) && requestedPage >= 1 && requestedPage <= leaves.length ? requestedPage : bookmark || 1;
  opening = true;
  sound("take");
  const from = volume.querySelector(".cover").getBoundingClientRect();
  stageSize = null;
  reader.showModal();
  reader.classList.add("opening-book");
  readerClean = false;
  position = focusPage = 0;
  draw(0);
  update();
  const box = pages.firstElementChild.getBoundingClientRect();
  volume.style.visibility = "hidden";
  const dx = from.x + from.width / 2 - box.x - box.width / 2;
  const dy = from.y + from.height / 2 - box.y - box.height / 2;
  function reveal() {
    if (!reader.open || !opening) return;
    if (flight) {
      flight.onfinish = null;
      flight.cancel();
      flight = null;
    }
    opening = false;
    reader.classList.remove("opening-book");
    const desired = openingTarget;
    const coverFace = pages.firstElementChild;
    begin(spread(desired), desired, true);
    const openingTurn = motion;
    if (!coverFace || !openingTurn || reducedMotion()) {
      settle(true);
      return;
    }
    // O livro pego na estante agora abre: a página já está embaixo e a capa gira pela lombada.
    paint(1);
    coverFace.removeAttribute("style");
    coverFace.classList.add("open-cover");
    coverFace.setAttribute("aria-hidden", "true");
    coverFace.inert = true;
    pages.append(coverFace);
    coverFlip = coverFace.animate(
      [
        { transform: "rotateY(0deg)", opacity: 1, filter: "brightness(1)", offset: 0 },
        { transform: "rotateY(-16deg)", opacity: 1, filter: "brightness(0.95)", offset: 0.18 },
        { transform: "rotateY(-62deg)", opacity: 1, filter: "brightness(0.78)", offset: 0.52 },
        { transform: "rotateY(-94deg)", opacity: 1, filter: "brightness(0.6)", offset: 0.84 },
        { transform: "rotateY(-106deg)", opacity: 0, filter: "brightness(0.56)", offset: 1 },
      ],
      { duration: 720, easing: "cubic-bezier(.36,.03,.22,1)", fill: "both" },
    );
    const activeFlip = coverFlip;
    coverFlip.onfinish = () => {
      if (coverFlip !== activeFlip) return;
      coverFlip = null;
      if (motion === openingTurn) finish(true);
    };
    sound("sweep");
  }
  if (reducedMotion()) {
    reveal();
    return;
  }
  // A capa já vai para a dobra do livro; o voo termina pronta para girar.
  pages.firstElementChild.classList.add("open-cover");
  pages.firstElementChild.style.transformOrigin = "center";
  // Start at the actual shelf rectangle, lift to the centre, then open on the hinge.
  const scale = from.width / box.width;
  const centerX = reader.clientWidth / 2 - box.x - box.width / 2;
  const pose = (x, y, size, angle, tilt) =>
    "translate(" +
    x +
    "px," +
    y +
    "px) scale(" +
    size +
    ") rotateY(" +
    angle +
    "deg) rotateZ(" +
    tilt +
    "deg)";
  // O livro sai da estante, é pego, sobe até o centro e para pronto para abrir.
  flight = pages.firstElementChild.animate(
    [
      { transform: pose(dx, dy, scale, -6, 0), offset: 0 },
      { transform: pose(dx, dy - box.height * 0.08, scale * 1.1, -14, -2.5), offset: 0.15 },
      { transform: pose(centerX * 0.72 + dx * 0.12, dy * 0.16 - box.height * 0.055, 1.045, -24, -1.2), offset: 0.48 },
      { transform: pose(centerX, -box.height * 0.045, 1.025, -26, -0.6), offset: 0.62 },
      { transform: pose(centerX, -box.height * 0.03, 1.02, -10, 0), offset: 0.82 },
      { transform: "none", offset: 1 },
    ],
    { duration: 640, easing: "cubic-bezier(.32,.04,.22,1)", fill: "both" },
  );
  const bloom = reader.querySelector(".open-bloom");
  if (bloom) {
    bloom.animate(
      [
        { opacity: 0, scale: 0.55, offset: 0 },
        { opacity: 0.85, scale: 0.88, offset: 0.36 },
        { opacity: 0.55, scale: 1.08, offset: 0.62 },
        { opacity: 0.25, scale: 1.22, offset: 0.82 },
        { opacity: 0, scale: 1.35, offset: 1 },
      ],
      { duration: 1400, easing: "ease-out" },
    );
  }
  const activeFlight = flight;
  flight.onfinish = () => { if (flight === activeFlight) reveal(); };
}
volume.onclick = openReader;
if ($("#feature-read")) $("#feature-read").onclick = () => { sound("click"); openReader(); };
if ($(".author-start"))
  $(".author-start").onclick = () => {
    $("#author").close();
    openReader();
  };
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
    $("#skip").hidden = false;
  });
  $(".count").hidden = false;
  const started = performance.now();
  const assets = Promise.allSettled(
    ["andorinha.svg", "estrada.svg", "cloth.svg", "marca.svg"].map((file) => {
      const image = new Image();
      image.src = "assets/" + file;
      return image.decode?.();
    }),
  );
  const ready = Promise.allSettled([assets, ...(document.fonts ? [
    document.fonts.ready,
    document.fonts.load("italic 48px Book"),
    document.fonts.load("14px Sans"),
    document.fonts.load("19px Signature"),
  ] : [])]);
  const sampleFrame = () =>
    new Promise((resolve) => requestAnimationFrame(resolve));
  await Promise.race([
    sampleFrame().then(sampleFrame),
    new Promise((r) => setTimeout(r, 250)),
  ]);
  const slow = performance.now() - started > 100;
  const seconds = 3 + Number(slow);
  loader.style.setProperty("--time", seconds + "s");
  loader.classList.add("running");
  sound.start();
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
    if (reducedMotion() || !prefs.intro) resolve();
  });
  await Promise.race([countdown, skipped]);
  clearInterval(timer);
  $("#loader strong").textContent = "…";
  // Missing/corrupt assets should never trap the reader behind the intro.
  let maxWait;
  await Promise.race([ready, new Promise(r => { maxWait = setTimeout(r, 1250); })]);
  clearTimeout(maxWait);
  const moveFocus = document.activeElement?.closest("#loader");
  loader.inert = true;
  loader.style.opacity = 0;
  main.inert = false;
  main.classList.add("ready");
  if (moveFocus) volume.focus({ preventScroll: true });
  sound("shelf");
  sound.ready();
  if (bookmark > 0) setTimeout(replayRibbon, reducedMotion() ? 0 : 480);
  setTimeout(() => {
    loader.remove();
    document.dispatchEvent(new Event("biblioteca-ready"));
  }, reducedMotion() ? 0 : 730);
}
prepare();
