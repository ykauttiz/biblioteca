// Keep one graph per visit. Only short transients are scheduled ahead of a visual cue.
const sound = (() => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  const button = document.querySelector("#sound"),
    listen = document.querySelector("#listen");
  let ctx,
    bus,
    fxBus,
    musicBus,
    noise,
    wanted = false,
    generation = 0,
    intro = false,
    lastLock = -Infinity,
    prefs = { ambient:false, ambientLevel:35, fx:70 },
    currentPeriod = "night",
    musicTimer = 0,
    activePeriod = null;
  const sources = new Set();
  const musicSources = new Set();
  try {
    wanted = localStorage.getItem("biblioteca-muted") === "no";
  } catch {}
  function display() {
    const active = wanted;
    for (const b of [button, listen]) {
      b.hidden = !Audio;
      b.setAttribute("aria-pressed", !!active);
      b.setAttribute("aria-label", active ? "Desativar som" : "Ativar som");
      b.innerHTML = icon(active ? "on" : "off");
    }
    listen.append(active ? "Silenciar" : "Ouvir abertura");
    listen.setAttribute("aria-label", active ? "Silenciar" : "Ouvir abertura");
  }
  function init() {
    if (!Audio || ctx) return;
    ctx = new Audio();
    bus = ctx.createGain();
    bus.gain.value = 0.68;
    bus.connect(ctx.destination);
    fxBus = ctx.createGain();
    musicBus = ctx.createGain();
    fxBus.gain.value = prefs.fx / 70;
    musicBus.gain.value = prefs.ambientLevel / 100;
    fxBus.connect(bus);
    musicBus.connect(bus);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    ctx.onstatechange = () => { display(); syncMusic(); };
  }
  function note(hz, end, volume, duration, delay = 0, texture = false, music = false) {
    const start = ctx.currentTime + delay,
      env = ctx.createGain();
    const src = texture ? ctx.createBufferSource() : ctx.createOscillator();
    let filter = src;
    if (texture) {
      src.buffer = noise;
      filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.value = 0.85;
      src.connect(filter);
    }
    filter.frequency.setValueAtTime(hz, start);
    filter.frequency.exponentialRampToValueAtTime(end, start + duration);
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(
      volume,
      start + (texture ? duration * 0.26 : 0.007),
    );
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    filter.connect(env).connect(music ? musicBus : fxBus);
    const group = music ? musicSources : sources;
    group.add(src);
    src.onended = () => { group.delete(src); src.disconnect(); if (filter !== src) filter.disconnect(); env.disconnect(); };
    if (texture) src.start(start, Math.random() * 0.35);
    else src.start(start);
    src.stop(start + duration);
  }
  function bell(hz, delay = 0, level = 0.05) {
    note(hz, hz, level, 1.55, delay);
    note(hz * 2.01, hz * 2, level * 0.29, 0.8, delay);
  }
  const cues = {
    welcome() {
      [293.66, 440, 554.37, 659.25].forEach((hz, i) =>
        bell(hz, i * 0.22, 0.052),
      );
    },
    shelf() {
      bell(369.99, 0, 0.035);
      bell(554.37, 0.27, 0.03);
      note(380, 130, 0.075, 0.43, 0.14, true);
    },
    locked(n) {
      if (ctx.currentTime - lastLock < 0.085) return;
      lastLock = ctx.currentTime;
      const pitch = 184 + (n % 7) * 11;
      note(pitch, pitch * 0.72, 0.075, 0.135);
      note(1030, 330, 0.083, 0.145, 0, true);
      note(pitch * 0.76, pitch * 0.64, 0.045, 0.15, 0.102);
      note(2400, 1800, 0.021, 0.12, 0.17);
    },
    take() {
      note(145, 88, 0.085, 0.3);
      note(260, 940, 0.145, 0.53, 0.03, true);
      note(700, 1500, 0.06, 0.33, 0.27, true);
    },
    hinge() {
      note(185, 98, 0.06, 0.31);
      note(350, 800, 0.12, 0.42, 0, true);
      note(590, 490, 0.018, 0.23, 0.12);
    },
    lift() {
      note(1050, 2800, 0.115, 0.13, 0, true);
      note(3200, 1500, 0.065, 0.12, 0.04, true);
    },
    sweep() {
      note(1200, 4600, 0.16, 0.21, 0, true);
      note(4200, 1200, 0.12, 0.22, 0.065, true);
      note(4900, 3100, 0.072, 0.07, 0.103, true);
    },
    land() {
      note(800, 210, 0.11, 0.15, 0, true);
      note(150, 85, 0.035, 0.12);
    },
    place() {
      note(146, 52, 0.12, 0.26);
      note(460, 190, 0.15, 0.24, 0, true);
    },
    mark() {
      bell(740, 0, 0.035);
      bell(987, 0.08, 0.02);
    },
    click() {
      note(525, 237, 0.04, 0.12);
    },
  };
  // Short original motifs. Only one phrase is queued at a time, without audio downloads.
  const themes = {
    morning: [[60, 64, 67, 72, 69, 67], 0.76, 2.0],
    afternoon: [[55, 62, 67, 71, 69, 62], 0.98, 2.45],
    night: [[48, 55, 63, 67, 58, 55], 1.28, 3.1],
    early: [[45, 52, 57, 60, 55, 52], 1.54, 3.6],
  };
  const hz = note => 440 * Math.pow(2, (note - 69) / 12);
  function stopMusic() {
    clearTimeout(musicTimer);
    musicTimer = 0;
    activePeriod = null;
    if (!ctx) return;
    for (const node of musicSources) { try { node.stop(ctx.currentTime + 0.10); } catch {} }
  }
  function syncMusic() {
    if (!prefs.ambient || prefs.ambientLevel <= 0 || !wanted || document.hidden || ctx?.state !== "running" || document.querySelector("#loader:not([inert])")) {
      stopMusic();
      return;
    }
    if (musicTimer && activePeriod === currentPeriod) return;
    stopMusic();
    activePeriod = currentPeriod;
    const [notes, beat, decay] = themes[currentPeriod];
    function phrase() {
      notes.forEach((n, i) => {
        const f = hz(n);
        note(f, f, 0.072 - (i % 3) * 0.01, decay, i * beat + 0.12, false, true);
        if (currentPeriod === "morning" || currentPeriod === "afternoon")
          note(f * 2, f * 2, 0.012, 0.64, i * beat + 0.12, false, true);
      });
      musicTimer = setTimeout(phrase, (notes.length * beat + 2.1) * 1000);
    }
    phrase();
  }
  function play(name, arg) {
    if (wanted && ctx?.state === "running" && !document.hidden)
      cues[name]?.(arg);
  }
  function silence() {
    if (!ctx) return;
    bus.gain.setTargetAtTime(0, ctx.currentTime, 0.008);
    for (const node of sources) { try { node.stop(ctx.currentTime + 0.04); } catch {} }
    stopMusic();
  }
  async function enable(playPreview = false) {
    if (!Audio || !wanted || document.hidden) return;
    const ticket = generation;
    try {
      init();
      if (ctx.state !== "running") await ctx.resume();
      if (ticket !== generation || !wanted || document.hidden || ctx.state !== "running") return;
      bus.gain.setTargetAtTime(0.68, ctx.currentTime, 0.008);
      display();
      syncMusic();
      if (!intro && (playPreview || document.querySelector("#loader.running:not([inert])"))) {
        intro = true;
        play("welcome");
      }
    } catch {
      display();
    }
  }
  function choose(active, preview = false) {
    wanted = active;
    generation++;
    try { localStorage.setItem("biblioteca-muted", wanted ? "no" : "yes"); } catch {}
    if (wanted) {
      intro = false;
      enable(preview);
    } else silence();
    display();
  }
  button.onclick = listen.onclick = () => choose(!wanted, !wanted);
  // Retry only after a browser-recognized activation, and never enable by default.
  function unlock(e) {
    if (!wanted || e.target.closest?.("#listen,#sound,#ambient") || ctx?.state === "running") return;
    enable();
  }
  document.addEventListener("click", unlock);
  document.addEventListener("keydown", unlock);
  document.addEventListener("visibilitychange", () => {
    generation++;
    if (document.hidden) silence();
    else if (wanted) enable();
  });
  play.settings = (next, period) => {
    prefs = next;
    if (period) currentPeriod = period;
    if (ctx) {
      fxBus.gain.setTargetAtTime(prefs.fx / 70, ctx.currentTime, 0.05);
      musicBus.gain.setTargetAtTime(prefs.ambientLevel / 100, ctx.currentTime, 0.12);
    }
    syncMusic();
  };
  play.allow = () => wanted ? enable() : choose(true);
  play.supported = Boolean(Audio);
  play.ready = syncMusic;
  play.start = display;
  return play;
})();
