// Grows the florist's plan: which flower goes where, and the shape, colour and
// timing of every single petal. The result is packed into two small float
// textures that the shaders read, so all motion happens on the GPU.
import * as THREE from 'three';
import { growHeart } from './heart.js';

let s = 20261229;
export const rnd = () => ((s = (s * 48271) % 2147483647) - 1) / 2147483646;
const R = (a, b) => a + rnd() * (b - a);
const mix = (a, b, t) => a + (b - a) * t;
const D = Math.PI / 180;
const GOLD = 2.39996;
const col = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }; // linear
const tint = (c, k) => c.map((v) => v * k);
const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

const C = {
  // the heart's and the eye's own colours: blood red, violet, a cold pale lilac, old gold
  wine: col('#4a0410'), red: col('#b00a18'), hot: col('#de1a1c'), coral: col('#d02a22'),
  plum: col('#3d1f6b'), violet: col('#7c3aa6'), lilac: col('#a779d6'), pale: col('#c3bfe6'), ice: col('#8c88cc'),
  gold: col('#ffb040'), amber: col('#b8741c'), green: col('#3f5238'), greenDark: col('#1f2f26'), olive: col('#6b4f17'), bronze: col('#b5842c'),
};

export const HERO = 0;
export const ORIGIN = new THREE.Vector3(0, 1.95, 0); // the dome's centre, inside the bouquet
export const BIND = 1.3; // height of the ribbon

// ---------------------------------------------------------------- the plan
const plants = [];
const plan = (kind, a, b, radius, out, scale) => plants.push({ kind, a: a * D, b: b * D, radius, out, scale });
plan('peony', 30, 6, 0.62, 1.72, 1.06);
for (const [a, b] of [[66, 52], [64, -48], [34, 178], [76, 132], [74, -132]]) plan('peony', a, b, 0.58, R(1.58, 1.76), R(0.84, 1.04));
for (const [a, b] of [[70, 16], [44, 88], [42, -88], [80, 92], [82, -92], [58, 160], [82, -30], [84, 40], [68, -14]]) plan('ranunculus', a, b, 0.32, R(1.66, 1.86), R(0.66, 0.94));
for (const [a, b] of [[8, -120], [22, 110], [50, 32], [50, -26], [62, 100], [60, -108], [48, 220]]) plan('tulip', a, b, 0.27, R(1.88, 2.16), R(0.8, 1.0));
for (const [a, b] of [[56, 6], [30, 60], [28, -60], [88, 62], [88, -62], [76, 85], [70, -80], [60, 200]]) plan('lisianthus', a, b, 0.29, R(1.72, 1.86), R(0.86, 1.05));

const dirOf = (a, b) => new THREE.Vector3(Math.sin(a) * Math.sin(b), Math.cos(a), Math.sin(a) * Math.cos(b));
for (const p of plants) p.d = dirOf(p.a, p.b);
// Let the heads nudge each other apart until they sit like a real hand-tied bunch.
for (let it = 0; it < 260; it++) for (let i = 0; i < plants.length; i++) for (let j = i + 1; j < plants.length; j++) {
  const p = plants[i], q = plants[j];
  const gap = p.d.distanceTo(q.d), need = ((p.radius + q.radius) * 0.93) / 1.72;
  if (gap >= need) continue;
  const push = p.d.clone().sub(q.d).normalize().multiplyScalar((need - gap) * 0.25);
  if (i !== HERO) p.d.add(push); q.d.sub(push);
  for (const o of [p, q]) { o.d.normalize(); if (o.d.y < 0) { o.d.y = 0; o.d.normalize(); } }
}
// Filler finds the gaps between the big heads.
const spots = [];
for (let i = 0; i < 700; i++) {
  const y = 1 - (i / 699) * 1.14, r = Math.sqrt(Math.max(0, 1 - y * y));
  const d = new THREE.Vector3(Math.cos(i * GOLD) * r, y, Math.sin(i * GOLD) * r);
  spots.push({ d, room: Math.min(...plants.map((p) => p.d.distanceTo(d) - p.radius / 1.72)) });
}
function fill(n, kind, minGap, out, scale, low = -1, high = 2) {
  const mine = [];
  for (const sp of spots.toSorted((a, b) => b.room - a.room)) {
    if (mine.length === n) break;
    if (sp.d.y < low || sp.d.y > high || (sp.d.y < 0.22 && sp.d.z > 0.55) || mine.some((m) => m.distanceTo(sp.d) < minGap)) continue;
    mine.push(sp.d);
    plants.push({ kind, d: sp.d.clone(), out: out(), scale: scale(), radius: 0.2 });
  }
}
fill(24, 'gyp', 0.36, () => R(1.92, 2.16), () => R(0.85, 1.15), 0.12);
fill(13, 'eucalyptus', 0.42, () => R(1.72, 1.95), () => R(0.95, 1.2), 0.0, 0.5);
fill(11, 'eucalyptus', 0.55, () => R(1.25, 1.4), () => R(1.0, 1.25), 0.05, 0.95); // deeper in, so no gaps show

// ---------------------------------------------------------------- timing (seconds)
export const BEATS = { hero: 1.4, heroBloom: 9.6, others: 14.2, filler: 20.5, gather: 26.5, ribbon: 29.5, beauty: 33, letter: 39.5, farewell: 57, untie: 58.4, heart: 59.6, wake: 66.2, pulse: 68.4, name: 71, dive: 79.4, dawn: 88.4, rise: 91.4, eyes: 97.4 };
let nf = 0, ng = 0, ne = 0;
const flowersInOrder = plants.map((p, i) => i).filter((i) => i && !['gyp', 'eucalyptus'].includes(plants[i].kind))
  .sort((i, j) => plants[j].d.z + plants[j].d.y * 0.6 - plants[i].d.z - plants[i].d.y * 0.6); // front ones first, where she can see them
plants.forEach((p, i) => {
  p.out *= 0.87; if (p.kind !== 'gyp') p.scale *= 1.07;
  p.id = i; p.spin = R(0, 6.28); p.phase = R(0, 6.28);
  const f = p.d.clone();
  p.pB = ORIGIN.clone().addScaledVector(f, p.out);
  p.dB = f.clone().add(new THREE.Vector3(R(-0.1, 0.1), 0.16, R(-0.1, 0.1))).normalize();
  // While growing they stand apart, looser and more upright, then the bouquet draws together.
  p.pA = ORIGIN.clone().add(new THREE.Vector3(f.x * p.out * 1.62, f.y * p.out * 1.24 + 0.12, f.z * p.out * 1.62));
  p.dA = f.clone().add(new THREE.Vector3(0, 0.75, 0)).normalize();
  if (i === HERO) { p.pA.set(0, 3.55, 0.1); p.dA.set(0.03, 1, 0.1).normalize(); p.tKnit = BEATS.hero; p.knit = 7.4; p.tBloom = BEATS.heroBloom; p.bloom = 6.2; }
  else if (p.kind === 'gyp') { p.tKnit = BEATS.filler + 0.6 + (ng++ / 24) * 3.2; p.knit = 1.6; p.tBloom = p.tKnit + 0.8; p.bloom = 1.8; }
  else if (p.kind === 'eucalyptus') { p.tKnit = BEATS.filler + (ne++ / 24) * 2.6; p.knit = 1.8; p.tBloom = p.tKnit + 0.4; p.bloom = 2.6; }
  else { const k = flowersInOrder.indexOf(i) / flowersInOrder.length; p.tKnit = BEATS.others + k * 5.4; p.knit = 2.5; p.tBloom = p.tKnit + 2.1; p.bloom = 3.6; nf++; }
});

// ---------------------------------------------------------------- petals
// th: angle from the flower's axis at the petal's base; k: how much it bends
// along its length (negative curls inward). C = closed bud, O = open flower.
// start and dur: when it lets go and how long it takes, as shares of the bloom.
// twist: how far it unwinds round the axis. notch: how deeply its edge is cut.
export const petals = [];
const petal = (f, o) => petals.push({ f: f.id, phi: 0, L: 1, len: 0.5, wid: 0.2, r0: 0.02, y0: 0, thC: 20, kC: -50, thO: 60, kO: -20, tip: 4, ruf: 0.02, cup: 0.6, min: 0.7, c0: C.wine, c1: C.red, fill: 1, leaf: 0, off: [0, 0, 0], notch: 0, twist: 0, seed: rnd(), ...o });

// Peony: a bowl of broad guard petals round a loose, frilled, unruly heart, with gold
// stamens showing. The guards drop first; then the heart puffs up from the outside in.
function peony(f) {
  const hero = f.id === HERO, warm = R(0, 1), fill = hero ? 0.92 : 1;
  const c0 = () => blend(C.wine, C.red, 0.1 + warm * 0.2 + 0.3 * rnd());
  for (let i = 0; i < 13; i++) {
    const row = i < 7 ? 1 : 0;
    petal(f, {
      phi: (i * 6.2832) / (row ? 7 : 6) + (row ? 0 : 0.45) + R(-0.12, 0.12), L: 0.86 + row * 0.14, len: (row ? 0.76 : 0.68) * R(0.94, 1.06), wid: (row ? 0.45 : 0.4) * R(0.92, 1.08),
      r0: 0.07, thC: 49, kC: -98, thO: (row ? 90 : 80) + R(-6, 6), kO: -(row ? 62 : 68) + R(-9, 9), tip: hero ? R(3.2, 4.8) : R(5, 8), ruf: 0.05, notch: R(0.02, 0.07), cup: 0.62, min: 0.68,
      c0: c0(), c1: blend(C.red, C.hot, R(-0.2, 0.3)), fill, start: (row ? 0 : 0.1) + rnd() * 0.08, dur: 0.42,
    });
  }
  const n = hero ? 66 : 54;
  for (let i = 0; i < n; i++) {
    const L = (i + 0.5) / n, wild = mix(1, 0.4, L);
    petal(f, {
      phi: i * GOLD + R(-0.5, 0.5), L: L * 0.84, len: mix(0.33, 0.62, L ** 0.8) * R(0.84, 1.14), wid: mix(0.09, 0.22, L) * R(0.75, 1.3), r0: 0.05 + 0.03 * L, y0: 0.05 * (1 - L),
      thC: mix(6, 44, L), kC: -mix(24, 92, L), thO: mix(29, 73, L) + R(-15, 15) * wild, kO: -mix(22, 58, L) + R(-42, 34) * wild, tip: R(5, 9), ruf: mix(0.085, 0.055, L), notch: R(0.06, 0.17), cup: R(0.12, 0.34), min: hero ? 0.78 : 0.62,
      c0: c0(), c1: blend(C.red, C.hot, R(0.2, 1)), fill, start: 0.2 + (1 - L) * 0.36 + rnd() * 0.06, dur: 0.38,
    });
  }
  stamens(f, hero ? 60 : 36, hero ? 0.4 : 0.34, 44, 0.07, 0.02);
  calyx(f, 5, 0.26, 0.09, 105);
}
// Ranunculus: a low, round button of paper-thin petals in even rings, each hugging the
// one inside it, down to a small green eye. It loosens ring by ring and never spirals.
function ranunculus(f) {
  const n = 62, tone = f.id % 3 ? [C.plum, blend(C.violet, C.lilac, R(0, 0.35))] : [C.wine, blend(C.red, C.coral, R(0.2, 0.7))];
  for (let i = 0; i < n; i++) {
    const L = i / (n - 1), eye = Math.max(0, 1 - L * 5), th = mix(26, 90, L ** 0.62), k = -mix(82, 66, L), len = mix(0.13, 0.5, L ** 0.72);
    const rim = 0.02 + (len / (k * D)) * (Math.cos(th * D) - Math.cos((th + k) * D)); // how far out its edge sits
    petal(f, {
      phi: i * GOLD + R(-0.12, 0.12), L, len: len * R(0.97, 1.03), wid: 0.05 + Math.abs(rim) * 0.86, r0: 0.02, y0: 0.05 * (1 - L),
      thC: mix(8, 50, L), kC: -mix(50, 122, L), thO: th + R(-2, 2), kO: k + R(-3, 3) + 26 * Math.max(0, L - 0.86) / 0.14, tip: R(5, 7), ruf: 0.01, cup: 0.05 + Math.abs(rim) * 1.12, min: 0.74,
      c0: blend(tone[0], C.amber, eye * 0.7), c1: blend(blend(tone[1], tone[0], R(0, 0.3)), C.gold, eye * 0.9), start: (1 - L) * 0.62, dur: 0.38,
    });
  }
  calyx(f, 5, 0.16, 0.06, 110);
}
// Tulip: six smooth petals in an egg-shaped cup. It lengthens as it opens, three outer
// petals first, and stays a cup.
function tulip(f) {
  const open = R(-12, 5), pale = R(0, 0.5);
  for (let i = 0; i < 6; i++) {
    const out = i > 2 ? 1 : 0;
    petal(f, {
      phi: i * 2.0944 + out * 1.0472 + R(-0.08, 0.08), L: 0.3 + out * 0.7, len: 0.72 * R(0.95, 1.05), wid: 0.325, r0: 0.035 + out * 0.012, y0: 0,
      thC: 42, kC: -76, thO: 56 + open * 0.7 + out * 4, kO: -78 - open * 0.3 + out * 3, tip: R(2.2, 2.7), ruf: 0.01, cup: 0.27, min: 0.62,
      c0: C.plum, c1: blend(C.violet, C.lilac, pale + R(-0.1, 0.1) * pale), start: (1 - out) * 0.26 + rnd() * 0.08, dur: 0.64,
    });
  }
  petal(f, { phi: 0, L: 0, len: 0.2, wid: 0.045, r0: 0, thC: 0, kC: 0, thO: 0, kO: 0, tip: 9, ruf: 0, cup: 0.03, min: 0.9, c0: C.amber, c1: C.gold });
  stamens(f, 6, 0.17, 13, 0.03, 0.013);
  // its own long blade leaf
  petal(f, { phi: R(0, 6.28), len: 0.95, wid: 0.1, r0: 0.02, off: [0, -0.95, 0], thC: 4, kC: 5, thO: 16, kO: 46, tip: 1.7, cup: 0.12, min: 0, c0: C.greenDark, c1: C.green, leaf: 1 });
}
// Lisianthus: a furled, twisted bud that unwinds into a soft ruffled bell with a green throat.
function lisianthus(f) {
  for (let i = 0; i < 15; i++) {
    const row = i < 6 ? 0 : 1, m = row ? i - 6 : i, count = row ? 9 : 6;
    petal(f, {
      phi: (m * 6.2832) / count + row * 0.5 + R(-0.1, 0.1), L: row ? 1 : 0.4, len: (row ? 0.5 : 0.41) * R(0.94, 1.06), wid: row ? 0.27 : 0.21, r0: 0.03, y0: 0,
      thC: row ? 17 : 9, kC: row ? -36 : -18, thO: (row ? 50 : 34) + R(-4, 4), kO: (row ? 22 : 4) + R(-10, 10), tip: R(8, 11), ruf: 0.085, cup: row ? 0.38 : 0.24, min: 0.6, twist: 2.4,
      c0: C.plum, c1: blend(C.pale, C.ice, R(0.35, 1)), start: (1 - row) * 0.2 + rnd() * 0.06, dur: 0.72,
    });
  }
  for (const phi of [0, 3.14]) petal(f, { phi, L: 0.9, len: 0.13, wid: 0.034, r0: 0.004, thC: 0, kC: 0, thO: 2, kO: 34, tip: 9, ruf: 0, cup: 0.03, min: 0.6, c0: C.amber, c1: C.gold });
  stamens(f, 12, 0.24, 34, 0.03, 0.014);
  calyx(f, 5, 0.2, 0.035, 60);
}
// Fine filaments with gold tips.
function stamens(f, n, len, spread, r0, wid = 0.017) {
  for (let i = 0; i < n; i++) {
    const k = Math.sqrt((i + 0.5) / n);
    petal(f, { phi: i * GOLD, L: 0.9, len: len * R(0.82, 1.1), wid, r0: r0 * k, thC: 3 * k, kC: 0, thO: spread * k + R(-3, 3), kO: R(-6, 14), tip: 12, ruf: 0, cup: 0.02, min: 0.7, c0: C.amber, c1: C.gold, start: 0.45, dur: 0.45, leaf: 0, glow: 0.3 });
  }
}
function calyx(f, n, len, wid, open) {
  for (let i = 0; i < n; i++) petal(f, { phi: i * 1.2566 + 0.3, L: 1, len, wid, r0: 0.02, y0: -0.015, thC: 40, kC: -60, thO: open, kO: 10, tip: 2, ruf: 0.01, cup: 0.12, min: 0.8, c0: C.greenDark, c1: C.green, leaf: 1 });
}

// ---------------------------------------------------------------- stems, sprigs, florets
// main stems run from a head down through the ribbon; twigs live in a head's own frame.
export const stems = [], florets = [];
const twig = (f, a, b, bend, rad, c, d0 = 0) => stems.push({ f: f.id, main: 0, a, b, bend, rad, c, d0 });
const at = (a, b, bend, t) => [mix(a[0], b[0], t) + bend[0] * 4 * t * (1 - t), mix(a[1], b[1], t) + bend[1] * 4 * t * (1 - t), mix(a[2], b[2], t) + bend[2] * 4 * t * (1 - t)];

function eucalyptus(f) {
  const a = [0, -0.55, 0], b = [R(-0.12, 0.12), 0.55, R(-0.12, 0.12)], bend = [R(-0.1, 0.1), 0, R(-0.1, 0.1)];
  twig(f, a, b, bend, 0.014, C.olive);
  const n = 9;
  for (let i = 0; i < n; i++) for (const side of [0, 1]) {
    const t = (i + 0.6) / n, size = mix(0.3, 0.13, t) * R(0.88, 1.12);
    petal(f, { phi: (i % 2) * 1.57 + side * 3.14 + R(-0.3, 0.3), L: 1 - t, len: size, wid: size * 0.47, r0: 0.012, off: at(a, b, bend, t), thC: 10, kC: 0, thO: mix(80, 38, t) + R(-14, 14), kO: R(-14, 26), tip: R(2.5, 3.4), ruf: 0.012, cup: 0.4, min: 0, c0: C.olive, c1: blend(C.bronze, C.olive, R(0, 0.7)), leaf: 1 });
  }
}
function gyp(f) {
  for (let i = 0; i < 5; i++) {
    const th = R(0.1, 0.62), ph = i * GOLD + R(-0.4, 0.4), h = R(0.3, 0.52), root = [0, R(-0.3, -0.12), 0];
    const mid = [Math.sin(th) * Math.cos(ph) * h, root[1] + h * 0.85, Math.sin(th) * Math.sin(ph) * h];
    twig(f, root, mid, [R(-0.02, 0.02), 0, R(-0.02, 0.02)], 0.005, C.green, 0.1);
    for (let k = 0; k < 4; k++) {
      const e = [mid[0] + R(-0.13, 0.13), mid[1] + R(0.02, 0.15), mid[2] + R(-0.13, 0.13)];
      twig(f, mid, e, [0, 0, 0], 0.0035, C.green, 0.4);
      florets.push({ f: f.id, p: e, size: R(0.03, 0.052), d: 0.3 + rnd() * 0.6, spin: R(0, 6.28) });
    }
  }
}
const grow = { peony, ranunculus, tulip, lisianthus, eucalyptus, gyp };
for (const p of plants) {
  grow[p.kind](p);
  const a = R(0, 6.28), r = Math.sqrt(rnd()) * 0.15;
  stems.push({ f: p.id, main: 1, a: [Math.cos(a) * r, BIND, Math.sin(a) * r], b: [Math.cos(a + 2.6) * (r + 0.1) * 1.35, R(0.05, 0.3), Math.sin(a + 2.6) * (r + 0.1) * 1.35], bend: [0, 0, 0], rad: { peony: 0.032, tulip: 0.03, ranunculus: 0.024, lisianthus: 0.02 }[p.kind] ?? 0.012, c: blend(C.green, C.greenDark, rnd() * 0.7), d0: 0 });
}
// the hero's leaves on its stem, as in the reel
for (const [y, phi, l] of [[-0.62, 2.7, 0.52], [-0.86, 0.15, 0.6]]) petal(plants[HERO], { phi, len: l, wid: 0.13, r0: 0.02, off: [0, y, 0], thC: 8, kC: 0, thO: 58, kO: 30, tip: 1.8, ruf: 0.02, cup: 0.25, min: 0, c0: C.greenDark, c1: C.green, leaf: 2 });

growHeart({ plants, petal, rnd, R, blend, col, BEATS });

export { plants };

// Long lists wrap into side-by-side columns: some phones limit a texture's height.
export const TALL = 2048;

function pack(rows, cols) {
  const wide = Math.ceil(rows.length / TALL), high = Math.min(TALL, rows.length), data = new Float32Array(wide * high * cols * 4);
  rows.forEach((r, i) => data.set(r, ((i % TALL) * wide + Math.floor(i / TALL)) * cols * 4));
  const tex = new THREE.DataTexture(data, cols * wide, high, THREE.RGBAFormat, THREE.FloatType);
  tex.needsUpdate = true;
  return tex;
}
export const plantTex = pack(plants.map((p) => [...p.pA, p.scale, ...p.pB, p.spin, ...p.dA, p.tKnit, ...p.dB, p.tBloom, p.knit, p.bloom, p.phase, { eucalyptus: 0.55, gyp: 0.2 }[p.kind] ?? 0,
  ...p.pC, p.scaleC, ...p.dC, p.lag, p.extra ?? 0, ...p.tint]), 8);
export const petalTex = pack(petals.map((p) => [
  p.f, p.phi, p.L, p.seed, p.len, p.wid, p.r0, p.y0, p.thC * D, p.kC * D, p.thO * D, p.kO * D, p.tip, p.ruf, p.cup, p.min, ...p.c0, p.fill, ...p.c1, p.leaf, ...p.off, p.notch, p.twist, p.start ?? (1 - p.L) * 0.56 + p.seed * 0.06, p.dur ?? 0.4, p.glow ?? 0]), 8);
