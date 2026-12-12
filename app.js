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
const cover = "<em>Sobre o<i>amor</i></em><small>Kauê Igor</small>";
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
        '<div class="paper"><article><small>✦　Teste　✦</small><h2>' +
        title +
        "</h2><p>" +
        body +
        "</p><b>" +
        (i + 1) +
        "</b></article></div>",
    )
    .join("") +
  '<div data-density="hard"><div class="cover"><em>Fim da<i>prévia</i></em><small>Kauê Igor</small></div></div>';
for (let i = 0; i < 64; i++) {
  const star = document.createElement("b"),
    r = Math.random,
    size = r() * 2.7 + 1;
  star.style.cssText =
    "left:" +
    r() * 100 +
    "%;top:" +
    r() * 80 +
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
let audio,
  enabled = false;
function rustle() {
  if (!enabled) return;
  const buffer = audio.createBuffer(
      1,
      audio.sampleRate * 0.36,
      audio.sampleRate,
    ),
    data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++)
    data[i] =
      (Math.random() - 0.5) * Math.sin((Math.PI * i) / data.length) ** 2 * 0.16;
  const source = audio.createBufferSource(),
    filter = audio.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 900;
  filter.frequency.exponentialRampToValueAtTime(3200, audio.currentTime + 0.34);
  source.buffer = buffer;
  source.connect(filter).connect(audio.destination);
  source.start();
}
$("#sound").onclick = () => {
  audio ??= new AudioContext();
  audio.resume();
  enabled = !enabled;
  $("#sound").innerHTML = icon(enabled ? "on" : "off");
  $("#sound").setAttribute("aria-pressed", enabled);
  $("#sound").setAttribute(
    "aria-label",
    enabled ? "Desativar som" : "Ativar som",
  );
  rustle();
};
let flip,
  opening = false,
  bookmark = 0;
const key = "biblioteca-amor-teste-v1";
try {
  bookmark = Number(localStorage.getItem(key)) || 0;
} catch {}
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
  $("#mark").setAttribute("aria-pressed", i > 0 && bookmark === i);
  $("#mark").setAttribute(
    "aria-label",
    i === bookmark ? "Remover marcador" : "Marcar página",
  );
  $("#hint").textContent = "Arraste o canto da página para folhear";
}
$("#mark").onclick = () => {
  const i = flip.getCurrentPageIndex();
  bookmark = bookmark === i ? 0 : i;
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
function turn(forward) {
  if (opening) return;
  if (reduced) forward ? flip.turnToNextPage() : flip.turnToPrevPage();
  else forward ? flip.flipNext("bottom") : flip.flipPrev("bottom");
}
$("#prev").onclick = () => turn(false);
$("#next").onclick = () => turn(true);
reader.onkeydown = (e) => {
  if (["ArrowRight", "ArrowLeft"].includes(e.key)) {
    e.preventDefault();
    turn(e.key === "ArrowRight");
  }
};
$(".back").onclick = () => reader.close();
let startTimer;
reader.onclose = () => {
  clearTimeout(startTimer);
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
  if (opening || reader.open) return;
  opening = true;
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
      flippingTime: reduced ? 30 : 950,
      maxShadowOpacity: 0.45,
      mobileScrollSupport: true,
    });
    flip.loadFromHTML(Array.from(pages.children));
    flip.on("flip", update);
    flip.on("changeOrientation", () => requestAnimationFrame(update));
    flip.on("changeState", (e) => {
      if (e.data === "flipping") rustle();
    });
  } else {
    flip.update();
    flip.turnToPage(0);
  }
  update();
  const stage = $("#stage"),
    rect = stage.getBoundingClientRect(),
    portrait = flip.getOrientation() === "portrait";
  const width = rect.width / (portrait ? 1 : 2);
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
            ") rotateY(-9deg)",
        },
        { transform: "none" },
      ],
      { duration: 740, easing: "cubic-bezier(.22,.68,.17,1)" },
    );
  startTimer = setTimeout(
    () => {
      opening = false;
      if (bookmark > 0 && bookmark <= sample.length)
        flip.flip(bookmark, "bottom");
      else turn(true);
    },
    reduced ? 40 : 760,
  );
}
volume.onclick = $("#openBook").onclick = openReader;
const loader = $("#loader"),
  video = $("video");
if (!reduced) video.play().catch(() => {});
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
  $("#lake").decode(),
  document.fonts.ready,
  ...["capa.svg", "cloth.svg"].map((file) => {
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
      video.pause();
      loader.remove();
    },
    reduced ? 0 : 550,
  );
});
