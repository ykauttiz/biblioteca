// Stable dimensions and grain across visits.
function buildShelf() {
  let seed = 7197;
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = "#5d3926";
  ctx.fillRect(0, 0, 900, 160);
  for (let i = 0; i < 640; i++) {
    const y = rand() * 180 - 10,
      freq = rand() * 2 + 1,
      phase = rand() * 5;
    ctx.beginPath();
    for (let x = 0; x <= 900; x += 10)
      ctx.lineTo(
        x,
        y +
          Math.sin((x / 150) * freq + phase) * 2 +
          Math.sin(x / 75 + y / 55) * 3 +
          rand() * 0.5,
      );
    ctx.lineWidth = 0.2 + rand() * 1.25;
    ctx.strokeStyle =
      rand() > 0.5 ? "rgba(243,184,123,.085)" : "rgba(14,5,0,.13)";
    ctx.stroke();
  }
  try {
    document.documentElement.style.setProperty("--grain", "url(" + canvas.toDataURL() + ")");
  } catch { /* the CSS wood gradient remains usable */ }
}
if (typeof requestIdleCallback === "function") requestIdleCallback(buildShelf, {timeout: 1200});
else setTimeout(buildShelf, 0);
const lock =
  '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.65" fill="none"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg>';
// Stable shelf clues, independent of how many neighbours fit on this screen.
const stories = [
  [
    "Alguém deixou uma carta no banco da praça.",
    "Na foto de turma, sobrou um lugar.",
    "O relógio da cozinha parou às três.",
    "A janela do último andar acendeu de novo.",
    "Uma chave apareceu no bolso errado.",
    "Quem sublinhou a mesma frase que você?",
    "Uma flor secou entre duas promessas.",
    "A cidade mudou de nome durante a noite.",
    "O cachorro ainda espera o trem das seis.",
    "Faltam três dias para o primeiro adeus.",
    "Uma rua inteira sabe o segredo.",
    "A dedicatória veio antes da história.",
    "Tem uma passagem de volta na gaveta.",
    "O envelope chegou sem selo.",
    "Um menino desenhou o mar de memória.",
    "A fita termina no meio de uma risada.",
    "Um diário começa na última folha.",
    "Ela esqueceu de apagar o céu.",
    "Naquela noite, ninguém pediu a conta.",
    "Um retrato caiu da parede no domingo.",
    "O último ônibus passou vazio.",
    "Há pegadas no corredor da escola.",
    "Que nome você daria à saudade?",
    "O carteiro guardou uma carta para si.",
    "Um barco de papel atravessa a chuva.",
    "O dono da livraria reconheceu a letra.",
    "A casa azul sumiu do mapa.",
    "A primeira mentira tinha sete palavras.",
    "Uma mala voltou sozinha da viagem.",
    "No verso da receita havia um pedido.",
    "Quem tocava piano depois da meia-noite?",
    "O vizinho cultivava girassóis no escuro.",
    "Uma fotografia levou anos para revelar.",
    "A campainha tocou no apartamento vazio.",
    "Uma raiz levantou o chão da sala.",
    "Na estação, os dois olharam para trás.",
    "Os sinos tocaram um dia antes.",
    "Aquela ponte só existe no inverno.",
    "Dois irmãos herdaram a mesma bússola.",
  ],
  [
    "O primeiro capítulo cabe num guardanapo.",
    "Um farol pisca longe da costa.",
    "A porta verde nunca esteve trancada.",
    "Ela voltou para buscar a própria voz.",
    "De quem é a outra xícara?",
    "O mapa começa onde a estrada acaba.",
    "A última dança durou um verão.",
    "Um gato levou a pista até o quintal.",
    "Ele decorou todos os caminhos de casa.",
    "A chuva trouxe cheiro de infância.",
    "Tem uma palavra escondida na lombada.",
    "O sol nasceu atrás do cinema.",
    "O elevador parou num andar sem número.",
    "Uma moeda decidiu a viagem.",
    "Uma pergunta atravessou gerações.",
    "O café esfriou antes da resposta.",
    "Na varanda, um rádio chamou pelo nome.",
    "Uma sombra chegou antes do visitante.",
    "Todo sábado aparecia uma rosa branca.",
    "Alguém trocou os retratos de lugar.",
  ],
  [
    "Um bilhete escapou pela janela.",
    "Há dois finais para a mesma terça-feira.",
    "Quem se lembra do cheiro daquela casa?",
    "O caminho mais longo levou dez minutos.",
    "Na fila do pão, começou uma amizade.",
    "Um caderno viajou de mão em mão.",
    "A música voltou depois de vinte anos.",
    "A menina guardava trovões em potes.",
    "Um risco de lápis mudou a fronteira.",
    "Ninguém conhecia o nome do narrador.",
    "A fita vermelha marcava setembro.",
    "O espelho ainda mostra o jardim antigo.",
    "Duas pessoas sonharam com a mesma rua.",
    "A promessa venceu ontem.",
    "Um esquecimento salvou a festa.",
    "Ela comprou uma passagem só de ida.",
    "A varanda tinha vista para o passado.",
    "O livro emprestado voltou com anotações.",
    "Chovia apenas no lado ímpar da rua.",
    "O mensageiro perdeu o endereço.",
  ],
  [
    "Uma estrela foi apagada do desenho.",
    "O avô deixou um enigma na oficina.",
    "Alguém ainda rega as plantas da estação.",
    "Você atenderia uma ligação de ontem?",
    "Os amigos juraram voltar em dezembro.",
    "Uma gaveta resistiu à mudança.",
    "Na praia, o vento virou a página.",
    "O primeiro emprego durou uma manhã.",
    "Uma menina contou as luzes da cidade.",
    "Faltava um nome na lista de convidados.",
    "A maré devolveu o que o verão levou.",
    "Um vendedor de discos sabia o caminho.",
    "Foi a última noite naquele bairro.",
    "Uma árvore cresceu no meio da biblioteca.",
    "Aquela cicatriz tem duas versões.",
    "Um fósforo iluminou a resposta.",
    "A praça guardou o eco da despedida.",
    "O endereço existe em duas cidades.",
    "Um bilhete de cinema vale uma confissão.",
    "O jardim floresceu fora de época.",
    "Ela colecionava começos de conversa.",
    "Uma escada descia até o telhado.",
    "Um desconhecido completou a canção.",
    "A neve chegou pelo correio.",
    "O relógio de pulso marcava outro verão.",
    "O último verso ficou no bolso do casaco.",
    "Havia um desenho no fundo da caneca.",
    "Uma criança reconheceu a estrela perdida.",
    "O padeiro fez um pão a mais naquele dia.",
    "A noite começou com uma queda de luz.",
    "Por que ninguém se sentava ali?",
    "Um nome novo apareceu na árvore da família.",
    "A primeira página foi escrita a quatro mãos.",
    "O taxista conhecia a história inteira.",
    "Uma nota de violão acordou a casa.",
    "O calendário pulou o dia do encontro.",
    "O céu ficou laranja antes do aviso.",
    "No ensaio, a plateia já estava chorando.",
    "Um farol de bicicleta cortou a neblina.",
  ],
];
// Keep all valid legacy IDs. Fill holes left by the shorter middle rows
// with the previously unreachable stories from the two outer rows.
const storyIds = stories.map((row, j) => row.map((_, i) => 4 * i + j));
const catalogue = new Array(stories.flat().length);
let vacancy = 0;
stories.forEach((row, j) => row.forEach((story, i) => {
  const id = storyIds[j][i];
  if (id < catalogue.length) catalogue[id] = story;
}));
storyIds.forEach((row, j) => row.forEach((id, i) => {
  if (id < catalogue.length) return;
  while (catalogue[vacancy]) vacancy++;
  row[i] = vacancy;
  catalogue[vacancy] = stories[j][i];
}));
function clue(n) { return catalogue[n]; }
// Collectible clues. Only the local browser keeps what was already found.
const clueKey = (window.BibliotecaStorage?.keys.clues) || "biblioteca-pistas-v1";
const totalClues = stories.reduce((sum, row) => sum + row.length, 0);
function readClues() {
  try {
    const raw = JSON.parse(localStorage.getItem(clueKey));
    if (!Array.isArray(raw)) return new Set();
    return new Set(raw.filter((n) => Number.isInteger(n) && n >= 0 && n < totalClues));
  } catch { return new Set(); }
}
let found = readClues();
function saveClues() {
  let saved = true;
  try { localStorage.setItem(clueKey, JSON.stringify([...found].sort((a, b) => a - b))); } catch { saved = false; }
  document.dispatchEvent(new Event("biblioteca-clues"));
  return saved;
}
function refreshFound() {
  for (const spine of document.querySelectorAll(".spine[data-clue]"))
    spine.classList.toggle("found", found.has(Number(spine.dataset.clue)));
}
document.addEventListener("biblioteca-clues", () => {
  found = readClues();
  refreshFound();
});
let tremors = [];
function shake(book) {
  for (const a of tremors) a.cancel();
  tremors = [];
  const row = book.closest(".shelf");
  if (!prefs.shake || reducedMotion()) return;
  const books = [...row.querySelectorAll(".spine,#volume,#essay")];
  const pivot = books.indexOf(book);
  tremors.push(
    row.animate(
      [0, -2, 2, -1, 1, 0].map((x) => ({ translate: x + "px 0" })),
      { duration: 330 },
    ),
  );
  books.forEach((node, i) => {
    const sign = i % 2 === 0 ? 1 : -1;
    const distance = Math.abs(i - pivot);
    const amount =
      (sign * (node === book ? 2.6 : 1.45)) / (1 + distance * 0.045);
    const frames = [0, -1, 0.82, -0.48, 0.2, 0].map((v) => ({
      rotate: v * amount + "deg",
    }));
    tremors.push(
      node.animate(frames, {
        duration: 390,
        delay: Math.min(130, 11 * distance),
      }),
    );
  });
}
let selected, hideTimer;
function dismiss() {
  clearTimeout(hideTimer);
  selected?.classList.remove("secret");
  selected = null;
  document.querySelector("#mystery").classList.remove("show");
}
function discover(book, n) {
  dismiss();
  selected = book;
  book.classList.add("secret");
  // Read storage first so an external clear never revives an old collection.
  found = readClues();
  const fresh = !found.has(n);
  let saved = true;
  if (fresh) {
    found.add(n);
    book.classList.add("found");
    saved = saveClues();
  }
  const message = document.querySelector("#mystery");
  message.innerHTML =
    lock + "<div><strong>Em breve</strong><span>" + clue(n) + "</span><small>" +
    (fresh ? "Pista inédita · " : "Pista guardada · ") +
    found.size + " de " + totalClues + " pistas" +
    (saved ? "" : " · só nesta sessão") + "</small></div>";
  message.classList.toggle("fresh", fresh);
  message.classList.remove("show");
  void message.offsetWidth;
  message.classList.add("show");
  shake(book);
  sound(fresh ? "mark" : "locked", n);
  hideTimer = setTimeout(dismiss, 3800);
}
// Match the number of physical spines to the usable space. No offscreen buttons.
const groups = document.querySelectorAll(".set");
const observer = new ResizeObserver((entries) => {
  for (const { target: group, contentRect: rect } of entries) {
    const j = Array.from(groups).indexOf(group);
    const count = Math.min(
      stories[j].length,
      Math.max(
        1,
        Math.floor(
          rect.width /
            (rect.width < 120 ? 32 : Math.max(36, rect.height * 0.18)),
        ),
      ),
    );
    if (group.childElementCount === count) continue;
    const focusedIndex = [...group.children].indexOf(document.activeElement);
    if (group.contains(selected)) dismiss();
    group.replaceChildren();
    for (let i = 0; i < count; i++) {
      const n = storyIds[j][i];
      const val = (k) => Math.abs(Math.sin(n * 21.243 + k * 71.7) * 493.41) % 1;
      const spine = document.createElement("button");
      spine.className = "spine t" + Math.floor(val(2) * 6);
      spine.dataset.clue = n;
      if (found.has(n)) spine.classList.add("found");
      if (!document.querySelector("main").classList.contains("ready"))
        spine.classList.add("enter");
      spine.style.cssText =
        "--weight:" +
        (0.72 + val(1) * 0.64) +
        ";--h:" +
        (62 + val(3) * 33) +
        "%;--tone:" +
        (24 + val(4) * 20) +
        "%;--delay:" +
        (40 * j + Math.abs(i - count / 2) * 22) +
        "ms";
      spine.setAttribute(
        "aria-label",
        "Volume misterioso " + (n + 1) + " · Em breve",
      );
      spine.innerHTML =
        "<i></i><b></b><em></em><span>" + lock + "</span><strong>?</strong>";
      spine.tabIndex = i === Math.max(0, Math.min(focusedIndex, count - 1)) ? 0 : -1;
      spine.onkeydown = (e) => {
        if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
        e.preventDefault();
        const change = e.key === "ArrowRight" ? 1 : -1;
        const adjacent = group.children[(i + change + count) % count];
        spine.tabIndex = -1;
        adjacent.tabIndex = 0;
        adjacent.focus();
      };
      spine.onclick = () => discover(spine, Number(spine.dataset.clue));
      group.append(spine);
    }
    if (focusedIndex >= 0) group.querySelector('[tabindex="0"]')?.focus({ preventScroll: true });
  }
});
groups.forEach((group) => observer.observe(group));
document.addEventListener("pointerdown", (e) => {
  if (!e.target.closest(".spine")) dismiss();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") dismiss();
});
document.addEventListener("storage", (e) => {
  if (e.key !== null && e.key !== clueKey) return;
  found = readClues();
  refreshFound();
});

// Reassign only the visible spines, leaving the layout and keyboard order intact.
const moreClues = document.querySelector("#new-clues");
function refreshHunt() {
  moreClues.disabled = found.size >= totalClues;
  moreClues.textContent = moreClues.disabled ? "Coleção completa!" : "Procurar novas pistas na estante";
}
document.addEventListener("biblioteca-clues", refreshHunt);
window.addEventListener("storage", refreshHunt);
refreshHunt();
moreClues.onclick = () => {
  const items = [...document.querySelectorAll(".spine")];
  if (!items.length) return;
  const ids = catalogue.map((_, i) => i);
  const visible = new Set(items.map(el => Number(el.dataset.clue)));
  const rank = i => (found.has(i) ? 2 : 0) + Number(visible.has(i));
  ids.sort((a,b) => rank(a) - rank(b));
  dismiss();
  items.forEach((el,i) => {
    el.dataset.clue = ids[i];
    el.setAttribute("aria-label", "Volume misterioso " + (ids[i] + 1) + " · Em breve");
  });
  refreshFound();
  document.querySelector("#desk").close();
  const reveal = () => {
    if (items[0].isConnected) items[0].focus({preventScroll:true});
    if (reducedMotion() || document.documentElement.dataset.quality === "low") return;
    items.forEach((el,i) => el.animate(
      [{translate:"0 0"},{translate:"0 -7px"},{translate:"0 0"}],
      {duration:430,delay:Math.min(480,i*16),easing:"ease-out"}
    ));
  };
  const book = document.querySelector("#reader");
  if (book.open) {
    book.addEventListener("close", reveal, {once:true});
    closeReader();
  } else reveal();
};
