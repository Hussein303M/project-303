// The soundtrack. Each mood is a tiny generative score played live with Web
// Audio, and moods crossfade. A real file can replace any mood (see content.js).
import content from '../content.js';

const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const cfg = content.music;

export function createAudio() {
  let ac, master, wet, on = true, mood = null, timer = null;
  const live = new Set();

  function start() {
    if (ac) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      // Lets the music play on an iPhone even with the silent switch on.
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
      ac = new AC();
      ac.resume();
      master = ac.createGain();
      master.gain.value = 0;
      const squash = ac.createDynamicsCompressor();
      squash.threshold.value = -16; squash.ratio.value = 4;
      master.connect(squash).connect(ac.destination);
      const len = ac.sampleRate * 2.8, ir = ac.createBuffer(2, len, ac.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2; }
      const verb = ac.createConvolver();
      verb.buffer = ir;
      wet = ac.createGain(); wet.gain.value = 0.5;
      wet.connect(verb).connect(master);
      level(2.5);
      timer = setInterval(schedule, 90);
    } catch { ac = null; } // no audio: the journey carries on in silence
  }
  function level(sec = 0.6) {
    if (!ac) return;
    const g = master.gain, t = ac.currentTime;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(on ? cfg.volume : 0, t + sec);
  }

  // ---- voices
  function voice(out, t, dur, vol, attack = 0.005, send = 0.6) {
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(out.dry);
    const s = ac.createGain(); s.gain.value = send; g.connect(s).connect(out.wet);
    return g;
  }
  function osc(type, f, t, dur, to, gain = 1, detune = 0) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = f; o.detune.value = detune; g.gain.value = gain;
    o.connect(g).connect(to); o.start(t); o.stop(t + dur + 0.05);
    return o;
  }
  const bell = (out, t, m, v = 0.1, d = 2.6) => { const g = voice(out, t, d, v, 0.004, 0.9), f = hz(m); osc('sine', f, t, d, g); osc('sine', f * 2.76, t, d * 0.3, g, 0.16); osc('sine', f * 2, t, d * 0.6, g, 0.2); };
  const box = (out, t, m, v = 0.1) => { const g = voice(out, t, 1.3, v, 0.002, 0.45), f = hz(m); osc('sine', f, t, 1.3, g); osc('triangle', f * 3, t, 0.3, g, 0.14); osc('sine', f * 5.1, t, 0.12, g, 0.1); };
  const keys = (out, t, m, v = 0.14, d = 3.2) => { const g = voice(out, t, d, v, 0.012, 0.7), f = hz(m); osc('triangle', f, t, d, g, 0.6); osc('sine', f, t, d, g, 0.6); osc('sine', f * 2, t, d * 0.5, g, 0.18); };
  const pizz = (out, t, m, v = 0.16) => { const g = voice(out, t, 0.32, v, 0.003, 0.25), f = hz(m); osc('triangle', f, t, 0.32, g); osc('sine', f * 2, t, 0.12, g, 0.3); };
  function pad(out, t, notes, dur, v = 0.035, cut = 900) {
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cut;
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + dur * 0.4); g.gain.linearRampToValueAtTime(0, t + dur * 1.35);
    lp.connect(g); g.connect(out.dry); g.connect(out.wet);
    for (const n of notes) for (const d of [-6, 6]) osc('sawtooth', hz(n), t, dur * 1.35, lp, 0.45, d);
  }
  function brush(out, t, v = 0.03) {
    const n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * 0.06, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
    n.buffer = b;
    const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 5200;
    const g = ac.createGain(); g.gain.value = v;
    n.connect(f).connect(g).connect(out.dry); n.start(t);
  }

  // ---- scores: play(step, time, out); step counts up forever
  const W = [[50, 57, 61, 66], [47, 54, 57, 62], [43, 50, 54, 59], [45, 52, 57, 62]];
  const G = [[53, 57, 60, 64], [52, 55, 60, 64], [50, 57, 60, 65], [46, 53, 57, 62]];
  const Q = [[45, 53, 60, 65], [46, 53, 58, 62], [41, 53, 57, 60], [48, 52, 55, 58]];
  const F = [[41, 53, 57, 60, 67], [48, 52, 55, 60, 64], [50, 53, 57, 60, 65], [46, 53, 58, 62, 65]];
  const march = { 0: 72, 4: 77, 7: 77, 8: 77, 16: 72, 20: 79, 23: 76, 24: 77 };
  const scores = {
    wonder: { step: 0.44, play(s, t, o) {
      const c = W[Math.floor(s / 8) % 4], i = s % 8;
      if (i === 0) pad(o, t, c, 3.6, 0.034);
      if ([0, 3, 5].includes(i) || (i === 7 && s % 32 > 20)) bell(o, t, c[(s * 3) % 4] + 24, 0.05 + 0.02 * Math.random());
      if (s % 32 === 14) bell(o, t, 90, 0.03, 3.5);
    } },
    sneaky: { step: 0.2, play(s, t, o) {
      const i = s % 16, bar = Math.floor(s / 16) % 4, root = [40, 40, 45, 47][bar];
      const walk = { 0: 0, 4: 3, 8: 5, 10: 6, 12: 7, 14: 3 };
      if (i in walk) pizz(o, t, root + walk[i], 0.24);
      if (i === 6 || i === 14) { pizz(o, t, root + 24, 0.07); pizz(o, t, root + 27, 0.07); }
      if (i % 4 === 2) brush(o, t, 0.05);
      if (bar === 3) { const r = { 0: 71, 3: 70, 6: 69, 9: 68, 12: 67 }; if (i in r) box(o, t, r[i], 0.07); }
    } },
    wedding: { step: 0.17, play(s, t, o) {
      const i = s % 64, chord = i < 16 ? [53, 57, 60] : i < 24 ? [48, 55, 58] : i < 32 ? [53, 57, 60] : i < 48 ? [46, 58, 62] : [48, 55, 58];
      if (i in march) box(o, t, march[i], 0.13);
      const tail = { 32: 74, 36: 77, 40: 81, 44: 77, 48: 79, 52: 76, 56: 72, 60: 76 };
      if (i in tail) box(o, t, tail[i], 0.08);
      if (i % 8 === 0) pizz(o, t, chord[0] - 12, 0.18);
      if (i % 8 === 4) { pizz(o, t, chord[1], 0.07); pizz(o, t, chord[2], 0.07); }
    } },
    garden: { step: 0.25, play(s, t, o) {
      const c = G[Math.floor(s / 12) % 4], i = s % 12;
      if (i === 0) { pad(o, t, c, 3, 0.026, 1100); keys(o, t, c[0] - 12, 0.12); }
      box(o, t, c[[0, 1, 2, 3, 2, 1][i % 6]] + 12, i % 3 ? 0.028 : 0.045);
      const mel = [[0, 84], [6, 81], [15, 79], [24, 77], [30, 81], [39, 74]];
      for (const [at, m] of mel) if (s % 96 === at + 48) bell(o, t, m, 0.07);
    } },
    quiet: { step: 0.55, play(s, t, o) {
      const c = Q[Math.floor(s / 8) % 4], i = s % 8;
      if (i === 0) { keys(o, t, c[0], 0.15, 4.5); pad(o, t, c.slice(1), 4.6, 0.014, 600); }
      if (i === 2) keys(o, t, c[1] + 12, 0.08); if (i === 3) keys(o, t, c[2] + 12, 0.08); if (i === 5) keys(o, t, c[3] + 12, 0.1);
    } },
    finale: { step: 0.38, play(s, t, o) {
      const c = F[Math.floor(s / 8) % 4], i = s % 8, swell = Math.min(1, 0.45 + s / 260);
      if (i === 0) { keys(o, t, c[0] - (c[0] > 47 ? 12 : 0), 0.17 * swell, 4); pad(o, t, c, 3.2, 0.04 * swell, 700 + 700 * swell); }
      keys(o, t, c[[0, 2, 3, 1, 4, 3, 2, 3][i]] + 12, (i === 4 ? 0.11 : 0.055) * swell, 2.4);
      const mel = { 0: 81, 6: 79, 8: 76, 16: 77, 22: 79, 24: 74 };
      if (s % 64 >= 32 && s % 32 in mel) bell(o, t, mel[s % 32], 0.08 * swell, 3.4);
    } },
  };

  function schedule() {
    if (!ac || ac.state !== 'running') return;
    for (const m of live) {
      if (m.file) continue;
      if (m.next < ac.currentTime) m.next = ac.currentTime + 0.05;
      while (m.next < ac.currentTime + 0.3) { m.score.play(m.n++, m.next, m.out); m.next += m.score.step; }
    }
  }

  function play(name, fade = 3) {
    if (!ac || mood?.name === name) return;
    const t = ac.currentTime;
    if (mood) {
      const old = mood;
      for (const g of [old.out.dry.gain, old.out.wet.gain]) { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + fade); }
      setTimeout(() => { old.file?.pause(); live.delete(old); old.out.dry.disconnect(); old.out.wet.disconnect(); }, fade * 1000 + 300);
    }
    // Evens out the sections; a real song file is left at its own level.
    const loud = cfg.tracks?.[name] ? 1 : { sneaky: 1.2, wedding: 1.4 }[name] ?? 2.3;
    const out = { dry: ac.createGain(), wet: ac.createGain() };
    out.dry.connect(master); out.wet.connect(wet);
    for (const g of [out.dry.gain, out.wet.gain]) { g.setValueAtTime(0, t); g.linearRampToValueAtTime(loud, t + fade); }
    mood = { name, out, score: scores[name], n: 0, next: t + 0.1 };
    live.add(mood);
    const src = cfg.tracks?.[name];
    if (src) {
      const mine = mood, el = new Audio(src);
      el.loop = true;
      mine.file = el;
      const fallback = () => { mine.file = null; };
      el.addEventListener('error', fallback, { once: true });
      ac.createMediaElementSource(el).connect(out.dry);
      el.play().catch(fallback);
    }
  }

  // Quiet one-off touches, always in the reverb so nothing is harsh.
  function touch(kind, n = 0) {
    if (!ac || !on || ac.state !== 'running') return;
    const t = ac.currentTime + 0.01, o = { dry: master, wet };
    const scale = [74, 77, 79, 81, 84, 86, 89, 91];
    if (kind === 'chime') { bell(o, t, scale[n % 8], 0.11); bell(o, t + 0.09, scale[(n + 2) % 8], 0.07); }
    if (kind === 'pop') box(o, t, 72 + n * 2, 0.1);
    if (kind === 'reveal') [65, 69, 72, 77, 81, 84].forEach((m, i) => bell(o, t + i * 0.09, m, 0.08, 3));
    if (kind === 'thud') { const g = voice(o, t, 0.4, 0.5, 0.004, 0.35); osc('sine', 85, t, 0.4, g).frequency.exponentialRampToValueAtTime(38, t + 0.3); }
    if (kind === 'sting') { [40, 46, 52].forEach((m) => keys(o, t, m, 0.2, 2.4)); }
    if (kind === 'scratch') { const g = voice(o, t, 0.35, 0.07, 0.01, 0.2); const x = osc('sawtooth', 700, t, 0.35, g); x.frequency.exponentialRampToValueAtTime(90, t + 0.3); }
  }

  document.addEventListener('visibilitychange', () => { if (!ac) return; document.hidden ? ac.suspend() : ac.resume(); for (const m of live) if (m.file) document.hidden ? m.file.pause() : m.file.play().catch(() => {}); });
  // iOS can interrupt audio (a call, Siri). The next touch brings it back.
  addEventListener('pointerup', () => { if (ac && ac.state !== 'running' && !document.hidden) ac.resume(); });

  return {
    start, play, touch,
    get ok() { return !!ac; },
    get state() { return { mood: mood?.name, ctx: ac?.state, on }; },
    toggle() { on = !on; level(); return on; },
  };
}
