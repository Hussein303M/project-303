// Everything she hears: the song, in two parts, and a heartbeat made from scratch.
// The first part plays from the opening and sinks away as we fall through the heart.
// The second is the best of the song, and it arrives with the eye.
export function createSound({ song, beats, lead, end }) {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return { open() {}, at() {}, level: () => 0 };
  if (navigator.audioSession) try { navigator.audioSession.type = 'playback'; } catch {} // heard even with an iPhone's silent switch on
  const ctx = new Ctx(), out = ctx.createDynamicsCompressor(), meter = ctx.createAnalyser(), heart = ctx.createGain();
  out.connect(meter); meter.connect(ctx.destination); heart.connect(out);
  let tune = null, now = null, opened = false, last = -1;
  if (song.file) fetch(import.meta.env.BASE_URL + song.file).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then((b) => new Promise((yes, no) => ctx.decodeAudioData(b, yes, no))).then((b) => (tune = b)).catch((e) => console.warn('The song could not be loaded:', e.message));
  document.addEventListener('visibilitychange', () => { if (opened) document.hidden ? ctx.suspend() : ctx.resume(); });

  const ramp = (t, a, b) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
  const D = beats.dive, B = beats.rise + 2.1;
  const parts = {
    a: { from: -lead, to: D + 4.5, at: song.start, loud: (t) => ramp(t, -lead, -lead + 4) * (0.5 + 0.3 * ramp(t, 8, 30)) * (1 - ramp(t, D - 2, D + 4)) },
    b: { from: B, to: end + 9, at: song.best, loud: (t) => 0.95 * ramp(t, B, B + 0.5) * (1 - ramp(t, end - 5, end + 8)) },
  };
  function drop() { if (!now) return; const { src, gain } = now; gain.gain.setTargetAtTime(0, ctx.currentTime, 0.12); src.stop(ctx.currentTime + 0.8); now = null; }
  function music(t) {
    const want = Object.keys(parts).find((k) => t >= parts[k].from && t < parts[k].to);
    if (now && now.key !== want) drop();
    if (!want || !tune) return;
    const p = parts[want];
    if (!now) {
      const src = ctx.createBufferSource(), gain = ctx.createGain(); gain.gain.value = 0; src.buffer = tune; src.connect(gain); gain.connect(out);
      src.start(0, Math.min(tune.duration - 0.1, p.at + t - p.from)); now = { key: want, src, gain };
    }
    now.gain.gain.setTargetAtTime(p.loud(t), ctx.currentTime, 0.06);
  }
  // One soft knock: a falling low note, and one above it that small phone speakers can manage.
  function knock(when, pitch, loud) {
    for (const [f, v] of [[pitch, 1], [pitch * 2.3, 0.42]]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(f * 1.7, when); o.frequency.exponentialRampToValueAtTime(f, when + 0.07);
      g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(loud * v, when + 0.018); g.gain.exponentialRampToValueAtTime(0.0001, when + 0.24);
      o.connect(g); g.connect(heart); o.start(when); o.stop(when + 0.26);
    }
  }
  const data = new Float32Array(meter.fftSize);
  return {
    open() { opened = true; ctx.resume(); },
    // phase counts heartbeats, the same count that moves the flowers
    at(t, phase, strength) {
      if (!opened) return;
      music(t);
      const n = Math.floor(phase);
      if (phase > 0 && n !== last && t < D + 7) {
        const loud = strength * (0.45 + 0.3 * ramp(t, D - 1, D + 2)) * (1 - ramp(t, D + 3.5, D + 7));
        if (loud > 0.02) { const s = ctx.currentTime + 0.14; // as the ventricles squeeze
          knock(s, 58, loud); knock(s + 0.3, 72, loud * 0.62); }
      }
      last = n;
    },
    level() { meter.getFloatTimeDomainData(data); return Math.sqrt(data.reduce((s, v) => s + v * v, 0) / data.length); },
  };
}
