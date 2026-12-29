// The heart: a real one, with its chambers and great vessels, seen from the front.
// Works out where every flower of the bouquet will sit on it, and which small
// new blooms grow in between. (x is the viewer's right, z comes toward the viewer.)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const HC = [0, 2.22, 0], HS = 0.9; // where it hangs, and how large

const V = (a) => new THREE.Vector3(...a);
// tapered capsules: from, to, radius at each end, part
const PARTS = [
  [[0.02, 0.1, 0], [0.46, -1.06, 0.14], 0.78, 0.2, 'body'], // left ventricle, down to the apex
  [[-0.36, 0.02, 0.18], [0.16, -0.62, 0.24], 0.56, 0.3, 'body'], // right ventricle, in front
  [[-0.62, 0.42, 0.04], [-0.6, 0.2, 0.1], 0.38, 0.38, 'atrium'], [[0.42, 0.5, -0.2], [0.52, 0.36, -0.14], 0.38, 0.34, 'atrium'],
  [[-0.05, 0.5, 0.02], [-0.04, 1.34, 0], 0.27, 0.26, 'aorta'],
  [[0.0, 0.42, 0.44], [0.16, 0.84, 0.42], 0.25, 0.25, 'pulmonary'], [[0.16, 0.84, 0.42], [0.46, 1.12, 0.2], 0.25, 0.24, 'pulmonary'], [[0.46, 1.12, 0.2], [0.82, 1.06, -0.06], 0.24, 0.2, 'pulmonary'],
  [[-0.6, 0.5, -0.02], [-0.58, 1.14, -0.02], 0.2, 0.185, 'cava'], [[-0.62, 0.0, -0.12], [-0.6, -0.8, -0.14], 0.15, 0.13, 'cava'],
  [[0.62, 0.56, -0.12], [1.02, 0.66, -0.12], 0.12, 0.115, 'vein'], [[0.66, 0.26, -0.1], [1.02, 0.24, -0.1], 0.11, 0.1, 'vein'],
].map(([a, b, ra, rb, part]) => ({ a: V(a), b: V(b), ra, rb, part }));
const MOUTHS = [4, 8, 7, 9]; // open ends, each with a pale burst of flowers

const ab = new THREE.Vector3(), ap = new THREE.Vector3();
function one(q, p) { ab.subVectors(q.b, q.a); ap.subVectors(p, q.a); const t = Math.min(1, Math.max(0, ap.dot(ab) / ab.lengthSq())); return ap.addScaledVector(ab, -t).length() - (q.ra + (q.rb - q.ra) * t); }
function field(p) { let d = 9; for (const q of PARTS) { const e = one(q, p), h = Math.max(0, 0.07 - Math.abs(d - e)) / 0.07; d = Math.min(d, e) - h * h * 0.0175; } return d; }
function normal(p) { const e = 0.004, k = (x, y, z) => field(new THREE.Vector3(p.x + x, p.y + y, p.z + z)); return new THREE.Vector3(k(e, 0, 0) - k(-e, 0, 0), k(0, e, 0) - k(0, -e, 0), k(0, 0, e) - k(0, 0, -e)).normalize(); }
const settle = (p) => { for (let i = 0; i < 4; i++) p.addScaledVector(normal(p), -field(p)); return p; };
const partAt = (p) => PARTS.reduce((m, q) => { const d = one(q, p); return d < m[0] ? [d, q.part] : m; }, [9, ''])[1];

// The coronary arteries, drawn over the front as you would sketch them: points, thickness.
const CORONARY = [
  [[[0.2, 0.36], [0.26, 0.1], [0.2, -0.18], [0.02, -0.44], [0.06, -0.72], [0.3, -0.92], [0.46, -1.08]], 0.021],
  [[[-0.62, 0.3], [-0.68, 0.08], [-0.52, -0.14], [-0.34, -0.36], [-0.18, -0.6]], 0.02],
  [[[0.24, 0.02], [0.44, -0.04], [0.62, -0.2], [0.7, -0.42]], 0.011], [[[0.14, -0.28], [0.34, -0.46], [0.5, -0.74]], 0.011], [[[0.02, -0.44], [-0.12, -0.34], [-0.2, -0.22]], 0.009],
  [[[-0.5, -0.16], [-0.54, -0.34], [-0.5, -0.5]], 0.009], [[[-0.36, -0.34], [-0.2, -0.34], [-0.08, -0.5]], 0.009], [[[0.5, 0.42], [0.54, 0.16], [0.66, 0.0]], 0.011],
];
const VEINS = [[[[0.27, 0.32], [0.2, 0.06], [0.3, -0.18], [0.22, -0.46], [0.08, -0.72]], 0.015], [[[-0.66, 0.2], [-0.6, -0.04], [-0.5, -0.2], [-0.28, -0.4], [-0.12, -0.62]], 0.013], [[[0.24, -0.36], [0.4, -0.58], [0.44, -0.84]], 0.009]];
function drape([x, y], lift) { // lower a point onto the front of the heart, easing it inward if it would miss the edge
  const p = new THREE.Vector3(x, y, 0);
  for (let tries = 0; tries < 30; tries++, p.x *= 0.96) {
    p.z = 1.5; for (let k = 0; k < 90 && p.z > 0; k++) { const d = field(p); if (d < 0.004) return p.addScaledVector(normal(p), lift); p.z -= Math.max(0.002, d * 0.75); }
  }
  return p;
}

// The vessels as glowing cords. aUp says how far along each point is.
export function heartVessels() {
  const bits = [];
  for (const [set, violet, lift] of [[CORONARY, 0, 0.115], [VEINS, 1, 0.1]]) for (const [line, thick] of set) {
    const flat = new THREE.CatmullRomCurve3(line.map(([x, y]) => new THREE.Vector3(x, y, 0))), n = 40;
    const c = new THREE.CatmullRomCurve3(flat.getPoints(14).map((p) => drape([p.x, p.y], lift))), g = new THREE.TubeGeometry(c, n, 1, 6), pos = g.attributes.position, v = new THREE.Vector3(), tag = [];
    for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n); for (let j = 0; j <= 6; j++) { const k = i * 7 + j; v.fromBufferAttribute(pos, k).sub(o).multiplyScalar(thick * (1 - 0.72 * (i / n))).add(o); pos.setXYZ(k, v.x, v.y, v.z); tag.push(violet); } }
    g.setAttribute('aViolet', new THREE.Float32BufferAttribute(tag, 1)); bits.push(g);
  }
  return mergeGeometries(bits).scale(HS, HS, HS).translate(...HC);
}

export function growHeart({ plants, petal, rnd, R, blend, col, BEATS }) {
  const RED = col('#c40d14'), DEEP = col('#7d060d'), HOT = col('#ec2a20'), CORAL = col('#cf3d38'), VIOLET = col('#7a3a9c'), PLUM = col('#43246e'), GOLD = col('#ab7420'), OLIVE = col('#6b4f17'), PALE = col('#b9b6d8');
  const world = (p) => new THREE.Vector3(...HC).addScaledVector(p, HS);
  const seat = (f, p, d, size, tint) => { f.pC = world(p); f.dC = d; f.scaleC = size; f.lag = rnd(); f.tint = tint; };

  // Scatter points evenly over the whole surface.
  const dots = [];
  for (const q of PARTS) {
    const n = Math.round((q.a.distanceTo(q.b) + q.ra + q.rb) * (q.ra + q.rb) * 1900);
    for (let i = 0; i < n; i++) {
      const y = rnd() * 2 - 1, a = rnd() * 6.2832, s = Math.sqrt(1 - y * y), t = Math.min(1, Math.max(0, rnd() * 1.8 - 0.4)); // (the round ends need their share)
      const p = q.a.clone().lerp(q.b, t).add(new THREE.Vector3(Math.cos(a) * s, y, Math.sin(a) * s).multiplyScalar(q.ra + (q.rb - q.ra) * t));
      if (field(p) < -0.035) continue;
      settle(p); dots.push({ p, part: partAt(p), k: rnd() });
    }
  }
  dots.sort((a, b) => a.k - b.k);
  const cords = CORONARY.slice(0, 2).flatMap(([line]) => new THREE.CatmullRomCurve3(line.map(([x, y]) => new THREE.Vector3(x, y, 0))).getPoints(30).map((p) => drape([p.x, p.y], 0)));
  // the gold band runs round the heart where the chambers meet the vessels, and spills beside the arteries
  const band = (p) => Math.abs(p.y - (0.27 + 0.1 * p.x + 0.05 * Math.sin(p.x * 5))) < 0.075 && !(p.y > 0.3 && Math.abs(p.x - 0.05) < 0.2);
  const colour = ({ p, part }, plain) => {
    const x = rnd();
    if (part === 'pulmonary') return blend(VIOLET, PLUM, p.x * 0.5 + x * 0.5);
    if (part === 'cava') return blend(PLUM, VIOLET, x);
    if (part === 'aorta') return blend(CORAL, RED, x * 0.6);
    if (part === 'vein') return blend(RED, CORAL, x);
    if (!plain && p.z > -0.35 && band(p)) return blend(GOLD, OLIVE, x);
    if (!plain && x < 0.22 && cords.some((c) => c.distanceTo(p) < 0.12)) return blend(OLIVE, GOLD, rnd());
    const red = part === 'atrium' && p.x < 0 ? blend(RED, HOT, 0.25 + 0.6 * x) : blend(DEEP, RED, 0.25 + 0.85 * x);
    return blend(red, VIOLET, Math.min(0.85, Math.max(0, (p.x - 0.46) * 1.7 + (rnd() - 0.5) * 0.3))); // violet light down one side
  };

  const sprout = (p, d, size, tint, look = {}) => {
    const f = { id: plants.length, kind: 'bloom', extra: 1, scale: size, spin: R(0, 6.28), phase: R(0, 6.28), out: 0, d };
    seat(f, p, d, size, tint); f.pA = f.pB = f.pC; f.dA = f.dB = f.dC;
    const rise = Math.min(1, Math.max(0, (p.y + 1.25) / 2.6));
    f.tKnit = BEATS.heart + 1.4 + rise * 3.4 + rnd() * 0.5; f.knit = 1.7; f.tBloom = f.tKnit + 1.1; f.bloom = 2.2;
    Object.assign(f, look); plants.push(f); return f;
  };

  // The bouquet's own flowers take their places first, and turn to the heart's colours.
  const taken = [], free = (p, r) => taken.every((o) => o.p.distanceTo(p) > o.r + r);
  const of = (...k) => plants.filter((p) => k.includes(p.kind) && !p.extra);
  const place = (list, r, size, ok) => list.forEach((f, i) => { const s = dots.find((s) => ok(s, i) && free(s.p, r)); taken.push({ p: s.p, r }); seat(f, s.p, normal(s.p), size * R(0.9, 1.1), colour(s, f.kind !== 'eucalyptus')); });
  place(of('peony'), 0.085, 0.19, (s, i) => s.part === 'body' && (i < 4 ? s.p.z > 0.25 && s.p.y < 0.1 : s.p.z < 0));
  place(of('ranunculus', 'lisianthus'), 0.05, 0.18, (s, i) => ['body', 'atrium'].includes(s.part) && !band(s.p) && (i % 3 ? s.p.z > 0 : s.p.z < 0));
  place(of('tulip'), 0.045, 0.14, (s) => s.part === 'aorta' || s.part === 'atrium');
  place(of('eucalyptus'), 0.0, 0.17, (s) => band(s.p));
  // pale bursts at the open vessels, with the baby's breath gathered in them
  const mouths = MOUTHS.map((k) => { const q = PARTS[k], d = q.b.clone().sub(q.a).normalize(); return { p: q.b.clone().addScaledVector(d, q.rb * 0.8), d, r: q.rb }; });
  for (const m of mouths) for (let i = 0; i < 5; i++) {
    const d = m.d.clone().add(new THREE.Vector3(R(-1, 1), R(-1, 1), R(-1, 1)).multiplyScalar(i ? 0.8 : 0)).normalize(), f = sprout(m.p.clone().addScaledVector(d, m.r * 0.35 * (i ? 1 : 0)), d, m.r * 1.7, PALE);
    for (let k = 0; k < 16; k++) petal(f, { extra: 1, glow: 1, phi: k * GOLDEN, L: k / 15, len: R(0.4, 0.62), wid: 0.026, r0: 0.02, thC: 6, kC: 0, thO: 12 + 80 * Math.sqrt(k / 15), kO: R(-20, 40), tip: 2, ruf: 0.02, cup: 0.05, min: 0.4, c0: PALE, c1: PALE });
  }
  of('gyp').forEach((f, i) => { const m = mouths[i % 4], d = m.d.clone().add(new THREE.Vector3(R(-1, 1), R(-0.6, 1), R(-1, 1)).multiplyScalar(0.8)).normalize(); seat(f, m.p.clone(), d, 0.32, PALE); });

  // Then hundreds of small feathery blooms, packed like fur.
  for (const [r, size] of [[0.056, 0.27], [0.034, 0.2]]) for (const s of dots) {
    if (!free(s.p, r)) continue;
    taken.push({ p: s.p, r });
    const thin = s.part === 'vein' || s.part === 'cava' ? 0.86 : 1, tint = colour(s), f = sprout(s.p, normal(s.p), size * thin * R(0.85, 1.2), tint);
    for (let i = 0; i < 20; i++) {
      const L = (i + 0.5) / 20;
      petal(f, { extra: 1, glow: 1, phi: i * GOLDEN + R(-0.3, 0.3), L, len: (0.32 + 0.3 * L) * R(0.8, 1.25), wid: R(0.034, 0.058), r0: 0.03, thC: 6 + 24 * L, kC: -40 * L, thO: 10 + 76 * L ** 0.7 + R(-10, 10), kO: R(-75, 70), tip: 2.4, ruf: 0.05, cup: 0.07, min: 0.35, notch: 0.05, c0: tint, c1: tint });
    }
  }
}
const GOLDEN = 2.39996;

// The dark flesh beneath the petals, so no gap ever shows through to the other side.
export function heartCore() {
  const bits = [];
  for (const q of PARTS) {
    const len = q.a.distanceTo(q.b), n = Math.max(3, Math.ceil(len / 0.09)), thin = 0.05 + q.ra * 0.06;
    const tube = new THREE.CylinderGeometry(q.rb - thin * 0.9, q.ra - thin * 0.9, len, 18, n, true);
    tube.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.b.clone().sub(q.a).normalize())).translate(...q.a.clone().lerp(q.b, 0.5).toArray());
    bits.push(tube);
    for (const [c, r] of [[q.a, q.ra], [q.b, q.rb]]) bits.push(new THREE.SphereGeometry(r - thin * 0.9, 18, 14).translate(c.x, c.y, c.z));
  }
  return mergeGeometries(bits).scale(HS, HS, HS).translate(...HC);
}

// One heartbeat, 0 to 1: the atria squeeze, then the ventricles wring, then the arteries swell.
export function beat(phase, out) {
  const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  const bump = (at, up, down) => ease((phase - at) / up) * (1 - ease((phase - at - up) / down));
  return out.set(bump(0, 0.1, 0.17), bump(0.13, 0.12, 0.33), bump(0.18, 0.11, 0.4));
}
