// The crease is a perpendicular bisector. Retain the flat half of the sheet,
// then reflect the other half across it. Coordinates are local to the front.
function clipSheet(width, height, nx, ny, d, folded) {
  const rect = [
    [0, 0],
    [width, 0],
    [width, height],
    [0, height],
  ];
  const points = [];
  const dist = ([x, y]) => nx * x + ny * y - d;
  for (let i = 0; i < 4; i++) {
    const a = rect[i],
      b = rect[(i + 1) % 4],
      u = dist(a),
      v = dist(b);
    if (folded ? u >= 0 : u <= 0) points.push(a);
    if (u < 0 !== v < 0)
      points.push(a.map((x, k) => x + ((b[k] - x) * u) / (u - v)));
  }
  if (points.length < 3) return "polygon(0 0,0 0,0 0)";
  return (
    "polygon(" +
    points
      .map(([x, y]) => (folded ? width - x : x) + "px " + y + "px")
      .join(",") +
    ")"
  );
}
function createFold(m, double) {
  const front = m.outgoing || m.incoming;
  const back = double ? m.incoming : front.cloneNode(true);
  if (!double) {
    back.classList.add("reverse");
    back.setAttribute("aria-hidden", "true");
    pages.append(back);
  }
  const right = front.classList.contains("--right");
  const w = front.getBoundingClientRect().width,
    h = front.getBoundingClientRect().height;
  const wrap = document.createElement("div");
  wrap.className = "lifted";
  pages.append(wrap);
  wrap.append(back);
  back.style.cssText = "width:100%;left:0;transform-origin:0 0";
  wrap.style.left = double && right ? "50%" : "0";
  wrap.style.width = double ? "50%" : "100%";
  front.classList.add("flat");
  const corner = pointer
    ? (pointer.y - pages.getBoundingClientRect().top) / h
    : 0.92;
  return function render(progress) {
    const t = !double && !m.forward ? 1 - progress : progress;
    const ease = Math.sin(Math.PI * t);
    const rise = Math.max(
      -1,
      Math.min(1, (corner - 0.5) * 1.65 + (m.slant || 0) * 0.68),
    );
    const slope = rise * Math.min(0.66 * ease, 0.55 * (1 - t));
    const nx = (right ? 1 : -1) / Math.hypot(1, slope),
      ny = Math.abs(nx) * slope;
    const d = nx * w * (right ? 1 - t : t) + Math.max(ny * h, 0);
    // A horizontal mirror of the verso before reflection keeps type readable.
    const a = 1 - 2 * nx * nx,
      b = -2 * nx * ny,
      c = 1 - 2 * ny * ny;
    back.style.transform =
      "matrix(" +
      [-a, -b, b, c, a * w + 2 * d * nx, b * w + 2 * d * ny].join(",") +
      ")";
    front.style.clipPath = clipSheet(w, h, nx, ny, d, false);
    back.style.clipPath = clipSheet(w, h, nx, ny, d, true);
    const extent = Math.abs(nx) * w + Math.abs(ny) * h;
    const axis =
      ((d - Math.min(nx * w, 0) - Math.min(ny * h, 0)) / extent) * 100;
    const angle = (Math.atan2(nx, -ny) * 180) / Math.PI;
    const radius = 4 + ease * 9;
    front.style.setProperty(
      "--roll",
      "linear-gradient(" +
        angle +
        "deg,transparent " +
        (axis - radius * 2) +
        "%, #66330b45 " +
        (axis - radius * 0.56) +
        "%,#35140066 " +
        axis +
        "%)",
    );
    back.style.setProperty(
      "--roll",
      "linear-gradient(" +
        -angle +
        "deg,#35190466 " +
        axis +
        "%,#fff9e1aa " +
        (axis + radius * 0.36) +
        "%,#a36e3433 " +
        (axis + radius) +
        "%,transparent " +
        (axis + radius * 2.2) +
        "%)",
    );
    wrap.style.setProperty("--lift", ease);
    front.style.setProperty("--lift", ease);
  };
}

// A capa e a contracapa usam a mesma dobradiça, em sentidos opostos.
// No computador, o miolo acompanha o deslocamento da lombada até o centro.
function createHinge(from, to, before, after, double) {
  const openingBoard = from === 0 || from === last;
  const outer = openingBoard ? before[0] : after[0];
  const inner = openingBoard ? after : before;
  if (inner[0].classList.contains("board")) {
    // Da contracapa à capa, o volume inteiro gira em torno do próprio centro.
    return t => {
      before[0].style.transform = `rotateY(${180*t}deg)`;
      after[0].style.transform = `rotateY(${180*(t-1)}deg)`;
    };
  }
  const side = (openingBoard ? from : to) === 0 ? 1 : -1;
  const fixed = inner[double && side === 1 ? 1 : 0];
  const facing = double ? inner[side === 1 ? 0 : 1] : null;
  outer.style.transformOrigin = side === 1 ? "left center" : "right center";
  outer.style.zIndex = 5;
  if (facing) facing.style.zIndex = 4;
  return t => {
    const p = openingBoard ? t : 1-t;
    const lift = Math.sin(Math.PI*p);
    const angle = side * (double ? 180 : 96);
    const shift = double ? 50*side*p : 0;
    outer.style.transform = `translateX(${shift}%) rotateY(${-angle*p}deg)`;
    outer.style.setProperty("--shade", lift*.45);
    fixed.style.setProperty("--shade", lift*.44);
    if (facing) {
      const spine = shift - 50*side;
      fixed.style.transform = `translateX(${spine}%)`;
      facing.style.transform = `translateX(${spine}%) rotateY(${angle*(1-p)}deg)`;
      facing.style.setProperty("--shade", lift*.38);
    }
  };
}
