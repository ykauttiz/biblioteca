// Stable dimensions and grain across visits.
function buildShelf() {
  let seed = 7197;
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#5d3926";
  ctx.fillRect(0, 0, 900, 160);
  for (let i = 0; i < 1500; i++) {
    const y = rand() * 180 - 10,
      freq = rand() * 2 + 1,
      phase = rand() * 5;
    ctx.beginPath();
    for (let x = 0; x <= 900; x += 6)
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
  document.documentElement.style.setProperty(
    "--grain",
    "url(" + canvas.toDataURL() + ")",
  );
}
buildShelf();
const lock =
  '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.65" fill="none"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg>';
const clues = [
  "O título ainda é segredo.",
  "Esta história espera sua vez.",
  "Há uma página em branco aqui.",
  "O próximo capítulo é um mistério.",
];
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
  const message = document.querySelector("#mystery");
  message.innerHTML =
    lock +
    "<div><strong>Em breve</strong><span>" +
    clues[n % clues.length] +
    "</span></div>";
  message.classList.add("show");
  sound("click");
  hideTimer = setTimeout(dismiss, 2600);
}
// Match the number of physical spines to the usable space. No offscreen buttons.
const groups = document.querySelectorAll(".set");
const observer = new ResizeObserver((entries) => {
  for (const { target: group, contentRect: rect } of entries) {
    const j = Array.from(groups).indexOf(group);
    const count = Math.max(
      1,
      Math.floor(
        rect.width / (rect.width < 120 ? 32 : Math.max(36, rect.height * 0.18)),
      ),
    );
    if (group.childElementCount === count) continue;
    if (group.contains(selected)) dismiss();
    group.replaceChildren();
    for (let i = 0; i < count; i++) {
      const n = i + j * 43;
      const val = (k) => Math.abs(Math.sin(n * 21.243 + k * 71.7) * 493.41) % 1;
      const spine = document.createElement("button");
      spine.className = "spine t" + Math.floor(val(2) * 6);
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
        "Volume misterioso " + (i + 1) + " · Em breve",
      );
      spine.innerHTML =
        "<i></i><b></b><em></em><span>" + lock + "</span><strong>?</strong>";
      spine.tabIndex = i === 0 ? 0 : -1;
      spine.onkeydown = (e) => {
        if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
        e.preventDefault();
        const change = e.key === "ArrowRight" ? 1 : -1;
        group.children[(i + change + count) % count].focus();
      };
      spine.onclick = () => discover(spine, n);
      group.append(spine);
    }
  }
});
groups.forEach((group) => observer.observe(group));
document.addEventListener("pointerdown", (e) => {
  if (!e.target.closest(".spine")) dismiss();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") dismiss();
});
