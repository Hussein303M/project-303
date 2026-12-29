// Champagne satin: four turns around the stems, then tails, then a bow.
import * as THREE from 'three';
import { BIND } from './plants.js';

// A strip of cloth along a path. `side(t)` gives the direction of its width.
function strip(path, side, width, n = 90, across = 8, fold = 0) {
  const p = [], uv = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, c = path(t), w = side(t).normalize(), d = path(Math.min(1, t + 0.004)).sub(path(Math.max(0, t - 0.004))).normalize(), out = new THREE.Vector3().crossVectors(d, w);
    for (let j = 0; j <= across; j++) {
      const u = j / across - 0.5, k = c.clone().addScaledVector(w, u * width(t)).addScaledVector(out, fold * Math.cos(u * 15 + t * 3) * (0.35 + width(t)));
      p.push(k.x, k.y, k.z); uv.push(t, u + 0.5);
    }
  }
  const s = across + 1;
  for (let i = 0; i < n; i++) for (let j = 0; j < across; j++) { const a = i * s + j; idx.push(a, a + 1, a + s, a + 1, a + s + 1, a + s); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const curve = (pts) => { const c = new THREE.CatmullRomCurve3(pts.map((a) => new THREE.Vector3(...a)), false, 'catmullrom', 0.5); return (t) => c.getPoint(t); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function createRibbon() {
  const group = new THREE.Group();
  const satin = new THREE.MeshPhysicalMaterial({ color: '#e6c8a0', roughness: 0.24, metalness: 0.3, sheen: 1, sheenColor: new THREE.Color('#fff0d8'), sheenRoughness: 0.35, side: THREE.DoubleSide, envMapIntensity: 1.5 });
  const mesh = (g, parent = group) => { const m = new THREE.Mesh(g, satin); parent.add(m); return m; };
  const turns = 4.25, coil = mesh(strip((t) => { const a = Math.PI / 2 - t * turns * Math.PI * 2, r = 0.262 + t * 0.012; return V(Math.cos(a) * r, BIND + 0.15 - t * 0.3 + Math.sin(a * 1.3) * 0.012, Math.sin(a) * r); }, () => V(0, 1, 0.0), () => 0.16, 260, 6, 0.006));
  const knotAt = V(0, BIND, 0.3), bow = new THREE.Group(); bow.position.copy(knotAt); group.add(bow);
  const loops = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group(); bow.add(pivot); loops.push(pivot);
    const w = (t) => 0.07 + 0.19 * Math.sin(Math.PI * t) ** 0.8;
    mesh(strip(curve([[0, 0, 0.02], [0.2 * s, 0.09, 0.13], [0.44 * s, 0.13, 0.15], [0.6 * s, 0.08, 0.04], [0.47 * s, 0.05, -0.05], [0.2 * s, 0.02, -0.01], [0, 0, 0]]), (t) => V(-0.3 * s * Math.sin(Math.PI * t), 1, 0.25 * Math.sin(Math.PI * t)), w, 70, 10, 0.02), pivot);
    // a second, smaller loop underneath makes the bow full
    mesh(strip(curve([[0, -0.01, 0], [0.16 * s, -0.05, 0.1], [0.36 * s, -0.12, 0.12], [0.47 * s, -0.18, 0.03], [0.34 * s, -0.13, -0.04], [0, -0.01, -0.01]]), (t) => V(0.35 * s * Math.sin(Math.PI * t), 1, 0.2), (t) => 0.06 + 0.15 * Math.sin(Math.PI * t) ** 0.8, 60, 8, 0.016), pivot);
  }
  const tails = [
    strip(curve([[0, 0, 0.02], [-0.1, -0.16, 0.1], [-0.17, -0.42, 0.06], [-0.12, -0.68, 0.12], [-0.24, -0.98, 0.08]]), () => V(1, 0.15, 0.25), (t) => 0.06 + 0.09 * Math.min(1, t * 5), 90, 8, 0.012),
    strip(curve([[0, 0, 0.03], [0.1, -0.14, 0.12], [0.13, -0.36, 0.09], [0.23, -0.58, 0.14], [0.2, -0.82, 0.1]]), () => V(1, -0.2, -0.2), (t) => 0.06 + 0.09 * Math.min(1, t * 5), 90, 8, 0.012),
  ].map((g) => mesh(g, bow));
  // cut the tail ends on a slant
  for (const [k, t] of tails.entries()) { const p = t.geometry.attributes.position; for (let j = 0; j <= 8; j++) for (let b = 0; b < 4; b++) { const i = (90 - b) * 9 + j; p.setY(i, p.getY(i) + (k ? j : 8 - j) * 0.011 * (1 - b / 4)); } }
  const knot = mesh(new THREE.SphereGeometry(1, 20, 14), bow); knot.position.z = 0.035;

  const draw = (m, t) => { const n = m.geometry.index.count; m.geometry.setDrawRange(0, Math.floor((n * Math.min(1, Math.max(0, t))) / 48) * 48); m.visible = t > 0; };
  return {
    group,
    // wrap, tails, bow: each 0 to 1
    set({ wrap, tail, bow: b }) {
      draw(coil, wrap); tails.forEach((t, i) => draw(t, tail * 1.15 - i * 0.15));
      loops.forEach((l, i) => { const k = Math.max(0.0001, Math.min(1.08, b * 1.15 - i * 0.12)); l.scale.set(k, 0.45 + 0.55 * k, k); l.rotation.z = (1 - Math.min(1, k)) * (i ? -0.9 : 0.9); l.visible = b > 0.01; });
      const kn = Math.min(1, tail * 5); knot.scale.set(0.075 * kn, 0.085 * kn, 0.05 * kn); knot.visible = tail > 0;
    },
  };
}
