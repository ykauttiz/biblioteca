(() => {
  "use strict";
  const el = id => document.getElementById(id);
  const pages = [...document.querySelectorAll("article")];
  const total = pages.length;
  const body = document.body, opt = el("options");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const valid = n => Number.isInteger(n) && n >= 1 && n <= total;
  const get = key => {
    try { return Number(localStorage.getItem("ensaio-v1-" + key)); } catch { return 0; }
  };
  let timer;
  function announce(text) {
    clearTimeout(timer);
    el("alert").textContent = text;
    timer = setTimeout(() => el("alert").textContent = "", 3200);
  }
  function save(key, value) {
    try { localStorage.setItem("ensaio-v1-" + key, String(value)); }
    catch { announce("Alteração válida apenas nesta sessão."); }
  }
  let current = 0, active = null, last = get("last"), mark = get("mark");
  const continuous = () => el("flow").checked;
  el("night").checked = !!get("night");
  el("flow").checked = !!get("flow");
  el("size").value = get("size") || 20;
  function style() {
    body.classList.toggle("night", el("night").checked);
    body.style.setProperty("--size", el("size").value + "px");
  }
  function sync() {
    el("back-home").href = valid(last) ? "#p" + last : "#intro";
    el("num").value = current;
    el("prev").disabled = current === 1;
    el("next").textContent = current === total ? "Fim" : "→";
    el("next").ariaLabel = current === total ? "Fechar livro" : "Próxima página";
    el("pin").setAttribute("aria-pressed", current === mark);
    el("pin").textContent = current === mark ? "Marcada" : "Marcar";
    el("saved").hidden = !valid(mark);
    el("saved").href = "#p" + mark;
    el("saved").textContent = "Minha fita · pág. " + mark;
    el("start").href = "#p" + (valid(last) ? last : 1);
    el("start").textContent = valid(last) ? "Continuar na pág. " + last + " →" : "Começar a ler →";
    body.style.setProperty("--progress", 100 * current / total + "%");
  }
  function go(n, turn = true) {
    const before = current;
    current = valid(n) ? n : 0;
    if (current) {
      last = current;
      save("last", current);
    }
    const target = current ? pages[current - 1] : el(n === -1 ? "indice" : "intro");
    active?.classList.remove("active");
    active = target;
    active.classList.add("active");
    body.classList.toggle("reading", !!current);
    body.classList.toggle("flow", !!current && continuous());
    sync();
    history.replaceState(null, "", "#" + target.id);
    target.focus({preventScroll:true});
    if (current && continuous()) target.scrollIntoView();
    else if (current) document.querySelector("main").scrollTop = 0;
    else window.scrollTo(0,0);
    if (turn && !reduced.matches && target.animate && !continuous()) {
      target.getAnimations().forEach(a => a.cancel());
      target.animate([{transform:"perspective(980px) rotateY("+(before<current? -24:24)+"deg)",opacity:.28},
                      {transform:"none",opacity:1}],{duration:370,easing:"cubic-bezier(.16,.7,.26,1)"});
    }
  }
  function hash() {
    const id = location.hash.slice(1);
    return id === "indice" ? -1 : /^p\d+$/.test(id) ? Number(id.slice(1)) : 0;
  }
  style();
  body.classList.add("enhanced");
  go(hash(),false);
  addEventListener("hashchange",()=>go(hash()));
  document.addEventListener("click", event => {
    const a = event.target.closest('a[href^="#"]');
    if (!a || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    if (opt.open) opt.close();
    go(a.hash === "#indice" ? -1 : Number(a.hash.slice(2)));
  });
  el("pin").onclick = () => {
    mark = mark === current ? 0 : current;
    announce(mark ? "Fita na página " + mark : "Fita removida");
    save("mark",mark);
    sync();
  };
  el("settings").onclick = () => opt.showModal();
  for (const key of ["night","size","flow"]) {
    el(key).oninput = () => {
      save(key, key === "size" ? el(key).value : Number(el(key).checked));
      style();
      if (current) go(current,false);
    };
  }
  el("prev").onclick = () => go(current-1);
  el("next").onclick = () => go(current+1);
  const jump = () => {
    const n=el("num").valueAsNumber;
    if (valid(n)) go(n);
    else { el("num").value=current; announce("Escolha uma página entre 1 e "+total); }
  };
  el("num").onchange = jump;
  el("num").onkeydown = event => { if (event.key === "Enter") el("num").blur(); };
  let ticking = false;
  document.querySelector("main").addEventListener("scroll", () => {
    if (!current || !continuous() || ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      if (!current || !continuous()) return;
      let lo=0, hi=total;
      while (lo<hi) {
        const mid=(lo+hi)>>1;
        if (pages[mid].getBoundingClientRect().top <= 100) lo=mid+1;
        else hi=mid;
      }
      const n = Math.max(1,lo);
      if (current !== n) {
        current = last = n;
        save("last",n);
        history.replaceState(null, "", "#p"+n);
        sync();
      }
    });
  },{passive:true});
  addEventListener("keydown", e => {
    if (opt.open || e.target.closest("input,summary,textarea") || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key === "Escape") { go(0); return; }
    if (!current) return;
    if (e.key==="ArrowRight") el("next").click();
    if (e.key==="ArrowLeft") el("prev").click();
  });
  let start;
  body.addEventListener("touchstart", e => {
    start = current && !continuous() && e.touches.length===1 && e.target.closest("article") ? e.touches[0] : null;
  },{passive:true});
  body.addEventListener("touchcancel",()=>start=null);
  body.addEventListener("touchend",e=>{
    if (!start || getSelection()?.toString()) return;
    const end=e.changedTouches[0], dx=end.clientX-start.clientX, dy=end.clientY-start.clientY;
    start=null;
    if (Math.abs(dx)>70 && Math.abs(dx)>2*Math.abs(dy)) el(dx<0?"next":"prev").click();
  },{passive:true});
  const norm = s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const corpus=pages.map(p=>norm(p.innerText || p.textContent));
  el("query").oninput=()=>{
    const q=norm(el("query").value.trim()), result=el("matches");
    result.replaceChildren();
    el("sections").hidden=!!q;
    if (!q) return;
    pages.forEach((p,i)=>{
      if (!corpus[i].includes(q)) return;
      const link=document.createElement("a");
      link.href="#p"+(i+1);
      link.textContent=(i+1)+" · "+p.querySelector("h2").textContent;
      result.append(link);
    });
    result.prepend(result.childElementCount+" página(s) encontradas");
  };
})();
