// The envelope, the folded letter, and the handwriting.
import * as THREE from 'three';
import { MESSAGE } from './words.js';

const W = 1.5, H = 1.2, P = H / 3; // the open letter and one folded third
const EW = 1.62, EH = 1.08;

function paperBump() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), d = g.createImageData(256, 256);
  for (let i = 0; i < d.data.length; i += 4) { const v = 118 + Math.random() * 40; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0);
  g.globalAlpha = 0.12; for (let i = 0; i < 160; i++) { g.strokeStyle = Math.random() < 0.5 ? '#fff' : '#000'; g.beginPath(); const x = Math.random() * 256, y = Math.random() * 256; g.moveTo(x, y); g.quadraticCurveTo(x + 14, y + 6, x + Math.random() * 34, y - 9); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2);
  return t;
}

// Works out when each drop of ink should appear by walking along the strokes from
// where the pen first touches down, so the writing flows instead of being wiped on.
function handwriting() {
  const cw = 1200, ch = 960, c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.textBaseline = 'alphabetic'; g.fillStyle = '#fff';
  const lines = MESSAGE.map((l) => l.replace(/\s*(❤️|❤)\s*$/u, ''));
  const face = (px) => `${px}px "La Belle Aurore", cursive`;
  g.font = face(200);
  const px = Math.min(215, (200 * cw * 0.84) / Math.max(...lines.map((l) => g.measureText(l).width)));
  g.font = face(px); g.lineWidth = 3; g.strokeStyle = '#fff'; g.lineJoin = 'round';
  const base = [ch * 0.44, ch * 0.75], regions = [];
  lines.forEach((l, i) => {
    const heart = l !== MESSAGE[i], w = g.measureText(l).width, x = i ? cw * 0.25 : (cw - w) / 2;
    g.fillText(l, x, base[i]); g.strokeText(l, x, base[i]);
    regions.push([base[i] - px * 0.85, base[i] + px * 0.5]);
    if (heart) { // drawn in red ink, like the one in the message
      const s = px * 0.3, hx = x + w + px * 0.55, hy = base[i] - px * 0.26;
      g.fillStyle = '#f00'; g.beginPath(); g.moveTo(hx, hy + s);
      g.bezierCurveTo(hx - s * 1.7, hy - s * 0.1, hx - s * 0.95, hy - s * 1.15, hx, hy - s * 0.35);
      g.bezierCurveTo(hx + s * 1.05, hy - s * 1.2, hx + s * 1.6, hy, hx, hy + s); g.fill(); g.fillStyle = '#fff';
    }
  });
  const src = g.getImageData(0, 0, cw, ch).data, k = 2, w = cw / k, h = ch / k, ink = new Uint8Array(w * h), when = new Float32Array(w * h).fill(-1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) ink[y * w + x] = src[(y * k * cw + x * k) * 4 + 3] > 90 ? 1 : 0;
  const seen = new Uint8Array(w * h), parts = [];
  for (let i = 0; i < w * h; i++) if (ink[i] && !seen[i]) {
    const list = [i]; seen[i] = 1;
    for (let q = 0; q < list.length; q++) { const a = list[q], x = a % w; for (const b of [a - w, a + w, x ? a - 1 : -1, x < w - 1 ? a + 1 : -1, a - w - 1, a - w + 1, a + w - 1, a + w + 1]) if (b >= 0 && b < w * h && ink[b] && !seen[b]) { seen[b] = 1; list.push(b); } }
    if (list.length < 6) continue;
    const left = list.reduce((m, a) => (a % w < m % w ? a : m)), y = (list.reduce((m, a) => m + Math.floor(a / w), 0) / list.length) * k;
    parts.push({ list, left, x: left % w, line: y > (base[0] + base[1]) / 2 - px * 0.15 ? 1 : 0 });
  }
  parts.sort((a, b) => a.line - b.line || a.x - b.x);
  let clock = 0;
  for (const p of parts) {
    let front = [p.left], d = 0; when[p.left] = clock;
    while (front.length) {
      const next = []; d++;
      for (const a of front) for (const b of d % 2 ? [a - w, a + w, a - 1, a + 1] : [a - w, a + w, a - 1, a + 1, a - w - 1, a - w + 1, a + w - 1, a + w + 1]) if (b >= 0 && b < w * h && ink[b] && when[b] < 0) { when[b] = clock + d; next.push(b); }
      front = next;
    }
    clock += d + (p.line ? 16 : 10);
  }
  // spread the times a little past the ink so its soft edges appear with it
  for (let pass = 0; pass < 4; pass++) { const old = when.slice(); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (old[i] < 0) when[i] = Math.max(old[i - 1], old[i + 1], old[i - w], old[i + w]); } }
  const out = new Uint8Array(cw * ch * 4);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const i = y * cw + x, o = ((ch - 1 - y) * cw + x) * 4, t = Math.max(0, when[Math.min(h - 1, y >> 1) * w + (x >> 1)]) / clock * 65000;
    out[o] = t >> 8; out[o + 1] = t & 255; out[o + 2] = src[i * 4 + 1] < 128 && src[i * 4 + 3] > 0 ? 255 : 0; out[o + 3] = src[i * 4 + 3];
  }
  const time = new THREE.DataTexture(out, cw, ch, THREE.RGBAFormat); time.needsUpdate = true; // nearest: holds packed times
  const alpha = new THREE.CanvasTexture(c); alpha.anisotropy = 8;
  return { time, alpha };
}

export function createLetter() {
  const bump = paperBump(), root = new THREE.Group(), envelope = new THREE.Group(), letter = new THREE.Group();
  root.add(envelope, letter);
  const paper = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.86, bumpMap: bump, bumpScale: 1.6, side: THREE.DoubleSide, envMapIntensity: 0.45, ...extra });
  const cream = paper('#e9d8c0'), creamLight = paper('#f1e3cf'), blush = paper('#d6a5a3');
  const shape = (pts, soft = 0.05) => { // polygon with gently rounded corners
    const s = new THREE.Shape(), n = pts.length, v = pts.map((p) => new THREE.Vector2(...p));
    v.forEach((p, i) => { const a = v[(i + n - 1) % n], b = v[(i + 1) % n], A = p.clone().add(a.clone().sub(p).setLength(soft)), B = p.clone().add(b.clone().sub(p).setLength(soft)); i ? s.lineTo(A.x, A.y) : s.moveTo(A.x, A.y); s.quadraticCurveTo(p.x, p.y, B.x, B.y); });
    return new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 1 });
  };
  const add = (g, m, z, parent = envelope) => { const o = new THREE.Mesh(g, m); o.position.z = z; parent.add(o); return o; };
  const x = EW / 2, y = EH / 2;
  add(shape([[-x, -y], [x, -y], [x, y], [-x, y]], 0.03), cream, -0.03);
  add(shape([[-x + 0.02, -y + 0.02], [x - 0.02, -y + 0.02], [x - 0.02, y - 0.01], [-x + 0.02, y - 0.01]], 0.03), blush, -0.021);
  add(shape([[-x, -y], [0.06, -0.02], [-x, y]], 0.03), cream, 0.02);
  add(shape([[x, -y], [x, y], [-0.06, -0.02]], 0.03), cream, 0.022);
  add(shape([[-x, -y], [x, -y], [0, 0.1]], 0.05), creamLight, 0.031);
  const flap = new THREE.Group(); flap.position.set(0, y, 0.0); envelope.add(flap);
  const crease = add(new THREE.BoxGeometry(EW - 0.05, 0.05, 0.012), cream, -0.03); crease.position.y = y - 0.002;
  const outer = add(shape([[-x, 0], [0, -y - 0.16], [x, 0]], 0.06), creamLight, 0.043, flap);
  add(shape([[-x + 0.05, -0.012], [0, -y - 0.1], [x - 0.05, -0.012]], 0.06), blush, 0.037, flap);
  // a champagne wax seal pressed with a little flower
  const seal = new THREE.Group(); seal.position.set(0, -y - 0.04, 0.056); flap.add(seal);
  const wax = new THREE.MeshPhysicalMaterial({ color: '#c79a62', roughness: 0.38, metalness: 0.25, clearcoat: 0.5, clearcoatRoughness: 0.4 });
  const blob = new THREE.Shape(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * 6.2832, r = 0.118 + 0.008 * Math.sin(a * 3 + 1) + 0.005 * Math.sin(a * 7); blob[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  seal.add(new THREE.Mesh(new THREE.ExtrudeGeometry(blob, { depth: 0.012, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 4, curveSegments: 40 }), wax));
  for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 8), wax); p.scale.set(0.75, 1.25, 0.35); const a = i * 1.047; p.position.set(Math.sin(a) * 0.04, Math.cos(a) * 0.04, 0.024); p.rotation.z = -a; seal.add(p); }
  const heart = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), wax); heart.position.z = 0.03; seal.add(heart);

  // ---- the letter: three hinged panels
  const ink = handwriting(), U = { uPen: { value: 0 }, tWhen: { value: ink.time }, tInk: { value: ink.alpha } };
  const page = paper('#fbf3e4');
  page.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 page; varying vec2 vPage;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPage = page;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uPen; uniform sampler2D tWhen, tInk; varying vec2 vPage;')
      .replace('#include <map_fragment>', `
        vec4 w = texture2D(tWhen, vPage); float when = (w.r * 65280. + w.g * 255.) / 65000.;
        float a = texture2D(tInk, vPage).a * smoothstep(0., .006, uPen * 1.01 - when) * step(.0001, uPen);
        float wet = 1. - smoothstep(0., .05, uPen - when);
        vec3 inkColor = mix(vec3(.105, .045, .06), vec3(.62, .02, .045), step(.5, w.b));
        diffuseColor.rgb = mix(diffuseColor.rgb, inkColor * (1. - wet * .3), a);
        float fold = min(abs(vPage.y - .3333), abs(vPage.y - .6667));
        diffuseColor.rgb *= 1. - .13 * smoothstep(.012, 0., fold);`);
  };
  const panel = (i) => { // i counts from the bottom; the hinge sits on the shared edge
    const g = new THREE.PlaneGeometry(W, P, 12, 8), pos = g.attributes.position, pg = [];
    for (let k = 0; k < pos.count; k++) { const u = pos.getX(k) / W + 0.5, v = pos.getY(k) / P + 0.5; pg.push(u, (i + v) / 3); pos.setZ(k, 0.012 * Math.sin(v * 3.1416) * (0.6 + 0.4 * Math.cos(u * 5))); }
    g.setAttribute('page', new THREE.Float32BufferAttribute(pg, 2)); g.computeVertexNormals();
    return new THREE.Mesh(g, page);
  };
  const middle = panel(1), topHinge = new THREE.Group(), lowHinge = new THREE.Group(), top = panel(2), low = panel(0);
  topHinge.position.y = P / 2; lowHinge.position.y = -P / 2; top.position.y = P / 2; low.position.y = -P / 2;
  topHinge.add(top); lowHinge.add(low); letter.add(middle, topHinge, lowHinge);

  return {
    root, envelope, letter, flap, seal, outer, pen: U.uPen, size: [W, H],
    fold(open) { // 0 folded in thirds, 1 flat
      const a = Math.min(1, open * 1.6), b = Math.max(0, open * 1.6 - 0.6);
      topHinge.rotation.x = (1 - a) * 3.08 + 0.04; lowHinge.rotation.x = -(1 - b) * 3.0 - 0.05;
      top.position.z = (1 - a) * 0.004; low.position.z = (1 - b) * 0.009;
    },
  };
}
