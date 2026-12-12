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
pages.innerHTML =
  '<div data-density="hard"><div class="cover">' +
  cover +
  "</div></div>" +
  sample
    .map(
      ([title, body], i) =>
        '<div class="paper"><article><small>Prévia · Teste</small><h2>' +
        title +
        "</h2><p>" +
        body +
        "</p><b>" +
        (i + 1) +
        "</b></article></div>",
    )
    .join("") +
  '<div data-density="hard"><div class="cover"><em>Fim da<i>prévia</i></em>' +
  birds +
  "<small>Kauê Igor</small></div></div>";
for (let i = 0; i < 24; i++) {
  const star = document.createElement("b"),
    r = Math.random,
    size = r() * 1.4 + 1;
  star.style.cssText =
    "left:" +
    r() * 100 +
    "%;top:" +
    r() * 55 +
    12 +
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
let flip,
  opening = false,
  bookmark = 0,
  turning = false,
  queued = null,
  gesture = null,
  session = 0;
const stage = $("#stage");
const key = "biblioteca-amor-teste-v1";
try {
  bookmark = Number(localStorage.getItem(key)) || 0;
} catch {}
if (!Number.isInteger(bookmark) || bookmark < 1 || bookmark > sample.length)
  bookmark = 0;
function isMarked(i) {
  return (
    bookmark > 0 &&
    (i === bookmark ||
      (flip.getOrientation() === "landscape" && i > 0 && i + 1 === bookmark))
  );
}
function update() {
  let i = flip.getCurrentPageIndex();
  const last = sample.length + 1;
  $("#prev").disabled = i === 0;
  $("#next").disabled = i === last;
  $("output").textContent =
    i === 0
      ? "Capa"
      : i === last
        ? "Fim"
        : (flip.getOrientation() === "landscape" ? i + " – " + (i + 1) : i) +
          " / " +
          sample.length;
  $("#mark").disabled = i === 0 || i === last;
  $("#mark").setAttribute("aria-pressed", isMarked(i));
  $("#mark").setAttribute(
    "aria-label",
    isMarked(i) ? "Remover marcador" : "Marcar página",
  );
  $("#hint").textContent = "Arraste o canto da página para folhear";
}
$("#mark").onclick = () => {
  if (turning || opening) return;
  const i = flip.getCurrentPageIndex();
  sound("mark");
  bookmark = isMarked(i) ? 0 : i;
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
// Only one queued intent. A burst cannot interrupt the sheet already in flight.
function turn(forward) {
  if (!reader.open || opening || gesture) return;
  if (turning) {
    queued = forward;
    return;
  }
  if ($(forward ? "#next" : "#prev").disabled) return;
  if (reduced) {
    sound("leaf");
    forward ? flip.turnToNextPage() : flip.turnToPrevPage();
  } else forward ? flip.flipNext("bottom") : flip.flipPrev("bottom");
}
function phase(e) {
  if (e.data === "read") {
    turning = false;
    const next = queued,
      id = session;
    queued = null;
    if (next !== null)
      requestAnimationFrame(() => {
        if (id === session) turn(next);
      });
  } else if (!turning) {
    turning = true;
    sound("leaf");
  }
}
function local(e) {
  const box = pages.getBoundingClientRect();
  return { x: e.clientX - box.left, y: e.clientY - box.top };
}
stage.onpointerdown = (e) => {
  if (opening || turning || gesture || !e.isPrimary || e.button !== 0) return;
  const pos = local(e),
    forward = pos.x > pages.clientWidth / 2;
  if ($(forward ? "#next" : "#prev").disabled) return;
  gesture = { ...pos, forward, id: e.pointerId, drag: false };
  stage.setPointerCapture(e.pointerId);
};
stage.onpointermove = (e) => {
  if (gesture?.id !== e.pointerId || reduced) return;
  const pos = local(e);
  if (!gesture.drag) {
    if (Math.abs(pos.x - gesture.x) < 8) return;
    gesture.drag = true;
    flip.startUserTouch(gesture);
    const x = gesture.forward ? pages.clientWidth - 1 : 1;
    flip.userMove({ x, y: gesture.y }, true);
  }
  flip.userMove(pos, true);
};
function release(e) {
  if (gesture?.id !== e.pointerId) return;
  const { forward, drag, x: gestureStartX } = gesture;
  gesture = null;
  if (!drag) {
    if (e.type === "pointerup") turn(forward);
    return;
  }
  const pos = local(e);
  // A phone shows one page, so the physical spine lies at the edge.
  if (
    e.type === "pointerup" &&
    (gestureStartX - pos.x) * (forward ? 1 : -1) > pages.clientWidth * 0.17
  ) {
    const spine =
      flip.getOrientation() === "portrait" ? 0 : pages.clientWidth / 2;
    const x = forward ? Math.min(spine - 3, pos.x) : Math.max(spine + 3, pos.x);
    flip.userMove({ x, y: pos.y }, true);
  }
  flip.userStop(pos);
}
stage.onpointerup =
  stage.onpointercancel =
  stage.onlostpointercapture =
    release;
$("#prev").onclick = () => turn(false);
$("#next").onclick = () => turn(true);
reader.onkeydown = (e) => {
  if (["ArrowRight", "ArrowLeft"].includes(e.key)) {
    e.preventDefault();
    if (!e.repeat) turn(e.key === "ArrowRight");
  }
};
$(".back").onclick = () => reader.close();
let startTimer;
reader.onclose = () => {
  session++;
  queued = null;
  clearTimeout(startTimer);
  if (gesture?.drag) flip.userStop(gesture);
  gesture = null;
  flip?.getRender().finishAnimation();
  stage.getAnimations().forEach((a) => a.cancel());
  turning = false;
  sound("place");
  opening = false;
  volume.style.visibility = "";
  if (!reduced)
    volume.animate(
      [
        { transform: "translateY(-25%) scale(1.3)", opacity: 0 },
        { transform: "none", opacity: 1 },
      ],
      { duration: 450 },
    );
  volume.focus({ preventScroll: true });
};
function openReader() {
  if (opening || reader.open || !window.St) return;
  opening = true;
  session++;
  sound("take");
  volume.getAnimations().forEach((a) => a.cancel());
  const from = volume.getBoundingClientRect();
  reader.showModal();
  if (!flip) {
    flip = new St.PageFlip(pages, {
      width: 300,
      height: 460,
      size: "stretch",
      minWidth: 260,
      minHeight: 398,
      maxWidth: 800,
      maxHeight: 1227,
      autoSize: false,
      showCover: true,
      usePortrait: true,
      flippingTime: reduced ? 30 : 860,
      maxShadowOpacity: 0.65,
      useMouseEvents: false,
      showPageCorners: false,
    });
    flip.loadFromHTML(Array.from(pages.children));
    flip.on("flip", update);
    flip.on("changeOrientation", () => requestAnimationFrame(update));
    flip.on("changeState", phase);
  } else {
    flip.update();
    flip.turnToPage(0);
  }
  update();
  const rect = stage.getBoundingClientRect(),
    portrait = flip.getOrientation() === "portrait";
  const width = Math.min(
    rect.width / (portrait ? 1 : 2),
    (rect.height * 300) / 460,
  );
  stage.style.transformOrigin =
    rect.width / 2 + (portrait ? 0 : width / 2) + "px center";
  const dx =
    from.left +
    from.width / 2 -
    (rect.left + rect.width / 2 + (portrait ? 0 : width / 2));
  const dy = from.top + from.height / 2 - (rect.top + rect.height / 2);
  volume.style.visibility = "hidden";
  if (!reduced)
    stage.animate(
      [
        {
          transform:
            "translate(" +
            dx +
            "px," +
            dy +
            "px) scale(" +
            from.width / width +
            ") rotateY(-8deg)",
        },
        {
          transform:
            "perspective(1200px) translateY(-4%) rotateY(-18deg) scale(1.06)",
          offset: 0.67,
        },
        { transform: "none" },
      ],
      { duration: 740, easing: "cubic-bezier(.22,.68,.17,1)" },
    );
  startTimer = setTimeout(
    () => {
      opening = false;
      if (bookmark > 0 && bookmark <= sample.length)
        reduced ? flip.turnToPage(bookmark) : flip.flip(bookmark, "bottom");
      else turn(true);
    },
    reduced ? 40 : 760,
  );
}
volume.onclick = $("#openBook").onclick = openReader;
const loader = $("#loader");
const start = performance.now();
let finish;
const countdown = new Promise((resolve) => {
  finish = resolve;
  setTimeout(resolve, reduced ? 0 : 5000);
});
$("#skip").onclick = finish;
const timer = setInterval(() => {
  $("#loader strong").textContent =
    "0" + Math.max(0, 5 - Math.floor((performance.now() - start) / 1000));
}, 100);
Promise.allSettled([
  countdown,

  document.fonts.ready,
  ...["andorinha.svg", "fio.svg", "cloth.svg"].map((file) => {
    const img = new Image();
    img.src = "assets/" + file;
    return img.decode();
  }),
]).then(() => {
  clearInterval(timer);
  main.inert = false;
  main.classList.add("ready");
  loader.style.opacity = 0;
  loader.inert = true;
  setTimeout(
    () => {
      loader.remove();
    },
    reduced ? 0 : 550,
  );
});
if (!window.St) {
  volume.disabled = true;
  $("#openBook").textContent = "Recarregar prévia";
  $("#openBook").onclick = () => location.reload();
  $(".edition").textContent = "Não foi possível carregar o leitor.";
}
