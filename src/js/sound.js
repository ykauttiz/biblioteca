// Keep one graph per visit. Only short transients are scheduled ahead of a visual cue.
const sound = (() => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  const button = document.querySelector("#sound"),
    readerButton = document.querySelector("#reader-sound"),
    listen = document.querySelector("#listen");
  let ctx,
    bus,
    noise,
    muted = true,
    intro = false,
    lastLock = -Infinity;
  const sources = new Set();
  try {
    muted = localStorage.getItem("biblioteca-muted") !== "no";
  } catch { /* O som permanece desligado por padrão. */ }
  // One active arrangement. Start the replacement quietly before fading the previous one.
  let active = null,
    loading = null,
    retry = 0,
    failedTrack = null;
  const tails = new Set();
  function fadeOut(item) {
    if (!item) return;
    tails.add(item);
    item.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.38);
    item.source.stop(ctx.currentTime + 2.3);
    item.source.onended = () => {
      tails.delete(item);
      item.source.disconnect();
      item.gain.disconnect();
    };
  }
  async function mix() {
    if (!ctx) return;
    const enabled = !muted && !document.hidden && ctx.state === "running";
    bus.gain.setTargetAtTime(
      enabled ? prefs.effects / 100 : 0,
      ctx.currentTime,
      0.025,
    );
    const key = selectedTrack();
    if (!enabled || !prefs.music || !document.querySelector("main.ready")) {
      loading?.controller.abort();
      loading = null;
      for (const item of tails) item.source.stop();
      if (active) {
        active.source.stop();
        active = null;
      }
      delete document.documentElement.dataset.playing;
      return;
    }
    if (loading && loading.key !== key) {
      loading.controller.abort();
      loading = null;
    }
    const volume = (prefs.music / 100) * 0.64;
    if (active && active.volume !== volume) {
      active.volume = volume;
      active.gain.gain.setTargetAtTime(volume, ctx.currentTime, 0.16);
    }
    if (active?.key === key) {
      document.documentElement.dataset.playing = key;
      return;
    }
    if (loading || (key === failedTrack && performance.now() < retry)) return;
    const job = { key, controller: new AbortController() };
    loading = job;
    try {
      const response = await fetch("assets/music/" + key + ".mp3", {
        signal: job.controller.signal,
      });
      if (!response.ok) throw Error("Áudio indisponível");
      const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
      if (job !== loading || document.hidden || muted || !prefs.music) return;
      const source = ctx.createBufferSource(),
        gain = ctx.createGain();
      source.buffer = buffer;
      source.loop = true;
      gain.gain.value = 0;
      source.connect(gain).connect(ctx.destination);
      source.start();
      gain.gain.setTargetAtTime(
        (prefs.music / 100) * 0.64,
        ctx.currentTime,
        0.48,
      );
      fadeOut(active);
      active = { source, gain, key, volume: (prefs.music / 100) * 0.64 };
      failedTrack = null;
      document.documentElement.dataset.playing = key;
    } catch {
      if (!job.controller.signal.aborted) {
        failedTrack = key;
        retry = performance.now() + 15000;
        document.documentElement.dataset.playing = "error";
      }
    } finally {
      if (loading === job) loading = null;
    }
  }
  play.supported = Boolean(Audio);
  play.ready = play.mix = mix;
  function display() {
    const active = !muted && ctx?.state === "running";
    for (const b of [button, readerButton, listen]) {
      b.hidden = !Audio;
      b.setAttribute("aria-pressed", !!active);
      b.title = active
        ? "Silenciar tudo"
        : b === listen
          ? "Ouvir abertura"
          : "Ativar som";
      b.setAttribute("aria-label", b.title);
      b.innerHTML = icon(active ? "on" : "off");
    }
    listen.append(active ? "Silenciar" : "Ouvir abertura");
    document.dispatchEvent(new Event("audio-state"));
  }
  function init() {
    if (!Audio || ctx) return;
    ctx = new Audio();
    bus = ctx.createGain();
    bus.gain.value = prefs.effects / 100;
    bus.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    ctx.onstatechange = () => {
      display();
      mix();
    };
  }
  function note(hz, end, volume, duration, delay = 0, texture = false) {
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
    filter.connect(env).connect(bus);
    sources.add(src);
    src.onended = () => sources.delete(src);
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
  function play(name, arg) {
    if (!muted && prefs.effects && ctx?.state === "running" && !document.hidden)
      cues[name]?.(arg);
  }
  function silence() {
    mix();
    if (!ctx) return;
    bus.gain.setTargetAtTime(0, ctx.currentTime, 0.008);
    for (const node of sources) node.stop(ctx.currentTime + 0.04);
  }
  async function enable() {
    if (!Audio || muted) return;
    try {
      init();
      if (ctx.state !== "running") await ctx.resume();
      if (muted) return;
      mix();
      display();
      if (!intro && document.querySelector("#loader.running:not([inert])")) {
        intro = true;
        play("welcome");
      }
    } catch {
      display();
    }
  }
  let generation = 0;
  function toggle() {
    const request = ++generation;
    muted = !muted && ctx?.state === "running";
    try {
      localStorage.setItem("biblioteca-muted", muted ? "yes" : "no");
    } catch { /* A mudança vale apenas nesta sessão. */ }
    if (muted) silence();
    else {
      retry = 0;
      intro = false;
      enable().then(() => {
        if (request === generation && !intro) play("welcome");
      });
    }
    display();
  }
  play.toggle = button.onclick = readerButton.onclick = listen.onclick = toggle;
  // A suspended browser context needs a user gesture. Never override explicit mute.
  function unlock(e) {
    if (
      e.target.closest("#listen,#sound,#reader-sound,#master") ||
      muted ||
      ctx?.state === "running"
    )
      return;
    enable();
  }
  document.addEventListener("pointerdown", unlock, true);
  document.addEventListener("keydown", unlock, true);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) silence();
    else if (!muted) enable();
  });
  play.start = () => {
    display();
    enable();
  };
  return play;
})();
