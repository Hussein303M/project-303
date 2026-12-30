// Handwriting that appears stroke by stroke.
import * as THREE from 'three';
// Works out when each drop of ink should appear by walking along the strokes from
// where the pen first touches down, so the writing flows instead of being wiped on.
export function handwriting(message, ch, rows, most) {
  const cw = 1200, c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.textBaseline = 'alphabetic'; g.fillStyle = '#fff';
  const lines = message.map((l) => l.replace(/\s*😉\s*$/u, '')), wide = (l, i, px) => g.measureText(l).width + (l !== message[i] ? px * 0.95 : 0);
  const face = (px) => `${px}px "La Belle Aurore", cursive`;
  g.font = face(200);
  const px = Math.min(most, (200 * cw * 0.84) / Math.max(...lines.map((l, i) => wide(l, i, 200))));
  g.font = face(px); g.lineWidth = 3; g.strokeStyle = '#fff'; g.lineJoin = 'round';
  const base = rows.map((r) => ch * r);
  lines.forEach((l, i) => {
    const w = g.measureText(l).width, x = (cw - wide(l, i, px)) / 2;
    g.fillText(l, x, base[i]); g.strokeText(l, x, base[i]);
    if (l !== message[i]) { // the wink, drawn by the same pen
      const s = px * 0.27, hx = x + w + px * 0.6, hy = base[i] - px * 0.24, stroke = (...a) => { g.beginPath(); g.arc(...a); g.stroke(); };
      g.save(); g.translate(hx, hy); g.rotate(0.12); g.lineCap = 'round'; g.lineWidth = px * 0.032;
      stroke(0, 0, s, -2.2, 4.0); // its face, not quite closed, as a pen would leave it
      stroke(0, s * 0.08, s * 0.56, 0.35, 2.7);
      g.beginPath(); g.ellipse(-s * 0.36, -s * 0.24, s * 0.09, s * 0.14, 0, 0, 6.3); g.fill();
      stroke(s * 0.38, -s * 0.1, s * 0.23, -2.75, -0.4);
      g.restore();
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
    parts.push({ list, left, x: left % w, line: base.length > 1 && y > (base[0] + base[1]) / 2 - px * 0.15 ? 1 : 0 });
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
    out[o] = t >> 8; out[o + 1] = t & 255; out[o + 3] = src[i * 4 + 3];
  }
  const time = new THREE.DataTexture(out, cw, ch, THREE.RGBAFormat); time.needsUpdate = true; // nearest: holds packed times
  const alpha = new THREE.CanvasTexture(c); alpha.anisotropy = 8;
  return { time, alpha };
}
