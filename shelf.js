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
  for (const side of [-1, 1]) {
    const group = document.createElement("div");
    group.className = side < 0 ? "left set" : "right set";
    for (let i = 0; i < 32; i++) {
      const spine = document.createElement("span");
      const type = (i + (side === 1 ? 2 : 0)) % 6;
      spine.className = "spine t" + type;
      spine.style.cssText =
        "--width:" +
        (7 + rand() * 7) +
        ";--h:" +
        (58 + rand() * 33) +
        "%;--tone:" +
        (22 + rand() * 22) +
        "%;--delay:" +
        Math.min(12, i) * 36 +
        "ms";
      if ((i === 2 && side < 0) || (i === 4 && side > 0))
        spine.classList.add("lean");
      spine.innerHTML = "<i></i><b></b><em></em>";
      group.append(spine);
    }
    document.querySelector("#row").append(group);
  }
}
buildShelf();
