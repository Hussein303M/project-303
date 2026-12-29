// Grows the florist's plan: which flower goes where, and the shape, colour and
// timing of every single petal. The result is packed into two small float
// textures that the shaders read, so all motion happens on the GPU.
import * as THREE from 'three';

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
  blush: col('#f4b9c0'), blushDeep: col('#dc7f92'), blushPale: col('#fde2de'),
  dusty: col('#e59aa6'), dustyPale: col('#f8ccd0'),
  ivory: col('#fffaf1'), ivoryWarm: col('#f3e4cd'), champagne: col('#ecd3b0'),
  lime: col('#c3c98d'), green: col('#6f8a70'), greenDark: col('#3f5a48'), sage: col('#9fb5a2'), sageDark: col('#5f7d70'),
};

export const HERO = 0;
export const ORIGIN = new THREE.Vector3(0, 1.95, 0); // the dome's centre, inside the bouquet
export const BIND = 1.3; // height of the ribbon

// ---------------------------------------------------------------- the plan
const plants = [];
const plan = (kind, a, b, radius, out, scale) => plants.push({ kind, a: a * D, b: b * D, radius, out, scale });
plan('peony', 30, 6, 0.62, 1.72, 1.06);
for (const [a, b] of [[66, 52], [64, -48], [34, 178], [76, 132], [74, -132]]) plan('peony', a, b, 0.58, 1.66, R(0.9, 1.02));
for (const [a, b] of [[74, 2], [44, 88], [42, -88], [84, 92], [86, -92], [58, 160], [92, -24], [90, 30]]) plan('ranunculus', a, b, 0.36, 1.74, R(0.9, 1.12));
for (const [a, b] of [[8, -120], [22, 110], [50, 32], [50, -26], [62, 100], [60, -108], [48, 220]]) plan('tulip', a, b, 0.27, R(1.86, 2.1), R(0.86, 1.02));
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
  for (const o of [p, q]) { o.d.normalize(); if (o.d.y < -0.12) { o.d.y = -0.12; o.d.normalize(); } }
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
export const BEATS = { hero: 1.4, heroBloom: 9.6, others: 14.2, filler: 20.5, gather: 26.5, ribbon: 29.5, beauty: 33, letter: 39.5 };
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
export const petals = [];
const petal = (f, o) => petals.push({ f: f.id, phi: 0, L: 1, len: 0.5, wid: 0.2, r0: 0.02, y0: 0, thC: 20, kC: -50, thO: 60, kO: -20, tip: 4, ruf: 0.02, cup: 0.6, min: 0.7, c0: C.blushDeep, c1: C.blush, fill: 1, leaf: 0, off: [0, 0, 0], seed: rnd(), ...o });

function peony(f) {
  const n = f.id === HERO ? 58 : 48, warm = R(0, 1);
  for (let i = 0; i < n; i++) {
    const L = i / (n - 1), j = () => R(-1, 1);
    const pale = blend(C.blush, C.blushPale, 0.25 + 0.6 * rnd() * (0.4 + 0.6 * L));
    petal(f, {
      phi: i * GOLD + j() * 0.16, L, len: mix(0.3, 0.7, L ** 0.75) * R(0.92, 1.07), wid: mix(0.17, 0.43, L ** 0.8) * R(0.9, 1.1),
      r0: 0.02 + 0.05 * L, y0: 0.1 * (1 - L), thC: mix(5, 47, L), kC: -mix(24, 97, L),
      thO: mix(8, 89, L ** 1.2) + j() * 5, kO: -mix(62, 40, L) + j() * 12, tip: R(4.5, 8), ruf: mix(0.075, 0.05, L) * R(0.7, 1.3), cup: mix(0.2, 0.62, L), min: f.id === HERO ? 0.8 : 0.66,
      c0: blend(C.blushDeep, C.dusty, 0.35 + warm * 0.4 + 0.2 * rnd()), c1: pale, fill: f.id === HERO ? 0.62 : 0.9,
    });
  }
  calyx(f, 5, 0.26, 0.09, 105);
}
function ranunculus(f) {
  const n = 46;
  for (let i = 0; i < n; i++) {
    const L = i / (n - 1), inner = Math.max(0, 1 - L * 4.5);
    petal(f, {
      phi: i * GOLD + R(-0.1, 0.1), L, len: mix(0.13, 0.47, L ** 0.85), wid: mix(0.09, 0.29, L ** 0.8), r0: 0.012 + 0.03 * L, y0: 0.06 * (1 - L),
      thC: mix(10, 44, L), kC: -mix(60, 118, L), thO: mix(16, 86, L ** 1.35) + R(-3, 3), kO: -mix(80, 104, L ** 0.6) * mix(1, 0.72, L ** 4), tip: R(3, 4.2), ruf: 0.012, cup: mix(0.1, 0.3, L), min: 0.72,
      c0: blend(C.ivoryWarm, C.lime, 0.35 + inner * 0.5), c1: blend(blend(C.ivory, C.ivoryWarm, R(0, 0.35)), C.lime, inner * 0.75),
    });
  }
  calyx(f, 5, 0.16, 0.06, 110);
}
function tulip(f) {
  const open = R(-3, 9);
  for (let i = 0; i < 6; i++) {
    const out = i > 2 ? 1 : 0;
    petal(f, {
      phi: i * 2.0944 + out * 1.0472 + R(-0.08, 0.08), L: 0.3 + out * 0.7, len: 0.66 * R(0.95, 1.05), wid: 0.3, r0: 0.035 + out * 0.012, y0: 0,
      thC: 42, kC: -76, thO: 50 + open + out * 4, kO: -66 - open * 0.4 + out * 4, tip: R(2.0, 2.5), ruf: 0.012, cup: 0.27, min: 0.8,
      c0: blend(C.dustyPale, C.ivory, 0.35), c1: blend(C.dusty, C.dustyPale, R(0.1, 0.6)),
    });
  }
  for (let i = 0; i < 5; i++) petal(f, { phi: i * 1.2566, L: 0, len: 0.17, wid: 0.035, thC: 4, kC: 0, thO: 7, kO: 8, tip: 6, ruf: 0, cup: 0.05, min: 0.9, c0: C.lime, c1: C.champagne });
  // its own long blade leaf
  petal(f, { phi: R(0, 6.28), len: 0.95, wid: 0.1, r0: 0.02, off: [0, -0.95, 0], thC: 4, kC: 5, thO: 16, kO: 46, tip: 1.7, cup: 0.12, min: 0, c0: C.greenDark, c1: C.green, leaf: 1 });
}
function lisianthus(f) {
  for (let i = 0; i < 13; i++) {
    const L = i / 12;
    petal(f, {
      phi: i * GOLD + R(-0.12, 0.12), L, len: mix(0.25, 0.42, L) * R(0.95, 1.06), wid: mix(0.15, 0.25, L), r0: 0.025, y0: 0,
      thC: mix(8, 22, L), kC: -mix(15, 42, L), thO: mix(22, 58, L) + R(-5, 5), kO: mix(8, 40, L), tip: R(3.4, 5), ruf: 0.045, cup: mix(0.17, 0.4, L), min: 0.6,
      c0: blend(C.ivoryWarm, C.lime, 0.45), c1: blend(C.ivory, C.champagne, R(0, 0.22)),
    });
  }
  for (let i = 0; i < 5; i++) petal(f, { phi: i * 1.2566, L: 0, len: 0.13, wid: 0.02, thC: 6, kC: 0, thO: 16, kO: 20, tip: 5, ruf: 0, cup: 0.05, min: 0.6, c0: C.lime, c1: C.champagne });
  calyx(f, 5, 0.2, 0.035, 60);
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
  twig(f, a, b, bend, 0.014, C.sageDark);
  const n = 9;
  for (let i = 0; i < n; i++) for (const side of [0, 1]) {
    const t = (i + 0.6) / n, size = mix(0.3, 0.13, t) * R(0.88, 1.12);
    petal(f, { phi: (i % 2) * 1.57 + side * 3.14 + R(-0.3, 0.3), L: 1 - t, len: size, wid: size * 0.47, r0: 0.012, off: at(a, b, bend, t), thC: 10, kC: 0, thO: mix(80, 38, t) + R(-14, 14), kO: R(-14, 26), tip: R(2.5, 3.4), ruf: 0.012, cup: 0.4, min: 0, c0: C.sageDark, c1: blend(C.sage, C.green, R(0, 0.6)), leaf: 1 });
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

export { plants };

function pack(rows, cols) {
  const tex = new THREE.DataTexture(new Float32Array(rows.flat()), cols, rows.length, THREE.RGBAFormat, THREE.FloatType);
  tex.needsUpdate = true;
  return tex;
}
export const plantTex = pack(plants.map((p) => [...p.pA, p.scale, ...p.pB, p.spin, ...p.dA, p.tKnit, ...p.dB, p.tBloom, p.knit, p.bloom, p.phase, { eucalyptus: 0.55, gyp: 0.2 }[p.kind] ?? 0]), 5);
export const petalTex = pack(petals.map((p) => [
  p.f, p.phi, p.L, p.seed, p.len, p.wid, p.r0, p.y0, p.thC * D, p.kC * D, p.thO * D, p.kO * D, p.tip, p.ruf, p.cup, p.min, ...p.c0, p.fill, ...p.c1, p.leaf, ...p.off, 0]), 7);
