// Short envelopes keep sounds distinct even when turning multiple leaves.
const sound = (() => {
  let ctx,
    noise,
    bus,
    active = false;
  function note(hz, end, volume, duration, delay = 0, paper = false) {
    const start = ctx.currentTime + delay,
      env = ctx.createGain();
    const src = paper ? ctx.createBufferSource() : ctx.createOscillator();
    let tone = src;
    if (paper) {
      src.buffer = noise;
      tone = ctx.createBiquadFilter();
      tone.type = "bandpass";
      tone.Q.value = 0.8;
      src.connect(tone);
    }
    tone.frequency.setValueAtTime(hz, start);
    tone.frequency.exponentialRampToValueAtTime(end, start + duration);
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(
      volume,
      start + (paper ? duration * 0.35 : 0.009),
    );
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    tone.connect(env).connect(bus);
    src.start(start);
    src.stop(start + duration);
  }
  const cues = {
    welcome() {
      [330, 493.88, 659.25].forEach((n, i) => note(n, n, 0.075, 0.9, i * 0.13));
    },
    take() {
      note(200, 65, 0.13, 0.35);
      note(400, 1200, 0.16, 0.45, 0.04, true);
    },
    leaf() {
      note(650, 3500, 0.2, 0.42, 0, true);
      note(2900, 780, 0.16, 0.38, 0.22, true);
      note(130, 63, 0.06, 0.18, 0.5);
    },
    place() {
      note(146, 52, 0.14, 0.26);
      note(460, 190, 0.16, 0.24, 0, true);
    },
    mark() {
      note(740, 740, 0.055, 0.28);
      note(987, 987, 0.04, 0.45, 0.08);
    },
    click() {
      note(525, 237, 0.05, 0.12);
    },
  };
  const button = document.querySelector("#sound");
  if (!window.AudioContext) button.hidden = true;
  button.onclick = () => {
    if (!ctx) {
      ctx = new AudioContext();
      bus = ctx.createGain();
      bus.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++)
        samples[i] = Math.random() * 2 - 1;
    }
    ctx.resume();
    active = !active;
    bus.gain.setTargetAtTime(active ? 1 : 0, ctx.currentTime, 0.01);
    button.innerHTML = icon(active ? "on" : "off");
    button.setAttribute("aria-pressed", active);
    button.setAttribute("aria-label", active ? "Desativar som" : "Ativar som");
    if (active) cues.welcome();
  };
  return (name) => {
    if (active) cues[name]();
  };
})();
