// Everything small that floats: a 3D starfield behind the scenery, and
// drifting lights, petals and light-writing in front of it.
import { tick, rand, reduced, lerp } from './kit.js';

function sprite(color, size = 64) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  r.addColorStop(0, '#fff'); r.addColorStop(0.12, color); r.addColorStop(0.4, color + '40'); r.addColorStop(1, color + '00');
  g.fillStyle = r; g.fillRect(0, 0, size, size);
  return c;
}
export const TINT = { cream: '#fbeedd', blush: '#f3c0c8', lilac: '#cbb8f0', gold: '#ffd9a0' };

export function createMotes(back, front) {
  const B = back.getContext('2d'), F = front.getContext('2d');
  const sprites = Object.fromEntries(Object.entries(TINT).map(([k, v]) => [k, sprite(v)]));
  let W, H;
  function size() {
    W = innerWidth; H = innerHeight;
    const d = Math.min(devicePixelRatio || 1, 2);
    for (const [c, g] of [[back, B], [front, F]]) { c.width = W * d; c.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); }
  }
  size();
  addEventListener('resize', size);

  const stars = Array.from({ length: innerWidth < 700 ? 230 : 420 }, () => ({
    x: rand(-1, 1), y: rand(-1, 1), z: rand(0.15, 1), s: rand(0.5, 1.5), p: rand(0, 6.28), tint: Math.random() < 0.75 ? 'cream' : Math.random() < 0.5 ? 'lilac' : 'blush',
  }));
  const state = { glow: 0, glowTo: 0.6, fly: 0, flyTo: 0, dustN: 0, tint: ['cream'] };
  let dust = [], bits = [], glyphs = [], title = null;

  const newDust = () => ({ x: rand(0, W), y: rand(0, H), r: rand(3, 11), p: rand(0, 6.28), v: rand(4, 14), a: 0, tint: state.tint[Math.floor(rand(0, state.tint.length))] });

  tick((dt, t) => {
    state.glow = lerp(state.glow, state.glowTo, 1 - Math.exp(-dt * 0.9));
    state.fly = lerp(state.fly, state.flyTo, 1 - Math.exp(-dt * 0.8));
    B.clearRect(0, 0, W, H);
    if (state.glow > 0.01) {
      const span = Math.max(W, H) * 0.55;
      for (const s of stars) {
        s.z -= state.fly * dt * (reduced ? 0.1 : 1);
        if (s.z < 0.1) { s.z = 1; s.x = rand(-1, 1); s.y = rand(-1, 1); }
        const x = W / 2 + (s.x / s.z) * span, y = H / 2 + (s.y / s.z) * span;
        if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
        const r = Math.min(9, (s.s * 2.1) / s.z);
        B.globalAlpha = state.glow * Math.min(1, (1.02 - s.z) * 3 + 0.25) * (0.6 + 0.4 * Math.sin(t * 1.3 + s.p));
        B.drawImage(sprites[s.tint], x - r, y - r, r * 2, r * 2);
      }
    }
    F.clearRect(0, 0, W, H);
    if (dust.length < state.dustN && Math.random() < 0.5) dust.push(newDust());
    dust = dust.filter((d, i) => {
      const alive = i < state.dustN;
      d.a = lerp(d.a, alive ? 1 : 0, dt * 0.8);
      d.y -= d.v * dt; d.x += Math.sin(t * 0.5 + d.p) * 7 * dt;
      if (d.y < -20) { d.y = H + 15; d.x = rand(0, W); }
      F.globalAlpha = d.a * (0.35 + 0.35 * Math.sin(t * 1.1 + d.p));
      F.drawImage(sprites[d.tint], d.x - d.r, d.y - d.r, d.r * 2, d.r * 2);
      return alive || d.a > 0.02;
    });
    bits = bits.filter((b) => {
      b.life -= dt;
      b.vy += b.g * dt; b.vx *= 1 - dt * 0.9; b.vy *= 1 - dt * (b.petal ? 1.1 : 0.6);
      b.x += (b.vx + (b.petal ? Math.sin(t * 2 + b.p) * 26 : 0)) * dt; b.y += b.vy * dt;
      F.globalAlpha = Math.max(0, Math.min(1, b.life / 0.8));
      if (b.petal) {
        F.save(); F.translate(b.x, b.y); F.rotate(b.p + t * b.spin); F.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(t * 1.6 + b.p)));
        F.fillStyle = b.petal; F.beginPath(); F.moveTo(0, -b.r); F.quadraticCurveTo(b.r, 0, 0, b.r); F.quadraticCurveTo(-b.r, 0, 0, -b.r); F.fill(); F.restore();
      } else F.drawImage(sprites[b.tint], b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
      return b.life > 0 && b.y < H + 30;
    });
    glyphs = glyphs.filter((g) => {
      g.wait -= dt;
      const k = g.wait > 0 ? 0 : 1 - Math.exp(-dt * g.pull);
      g.a = lerp(g.a, g.leaving ? 0 : 1, dt * (g.leaving ? 1.6 : 1.2));
      if (g.leaving) { g.x += g.vx * dt; g.y += g.vy * dt; }
      else { g.x = lerp(g.x, g.tx, k); g.y = lerp(g.y, g.ty, k); }
      F.globalAlpha = g.a * (0.72 + 0.28 * Math.sin(t * 2 + g.p));
      F.drawImage(sprites[g.tint], g.x - g.r, g.y - g.r, g.r * 2, g.r * 2);
      return !(g.leaving && g.a < 0.02);
    });
    // Behind the lights, the word itself slowly glows into view.
    if (title) {
      title.a = lerp(title.a, title.leaving ? 0 : 0.82, dt * (title.wait > 0 ? 0 : title.leaving ? 2 : 0.7));
      title.wait -= dt;
      F.globalAlpha = title.a; F.font = title.font; F.textAlign = 'center'; F.textBaseline = 'middle'; F.fillStyle = '#fbeedd';
      F.fillText(title.text, W / 2, H * title.y);
      if (title.leaving && title.a < 0.02) title = null;
    }
    F.globalAlpha = 1;
  });

  return {
    stars(glow, fly = 0) { state.glowTo = glow; state.flyTo = fly; },
    dust(n, tint = ['cream']) { state.dustN = Math.round(n * (W < 700 ? 0.65 : 1)); state.tint = tint; },
    burst(x, y, { n = 26, power = 130, tint = ['cream', 'blush'], up = 0 } = {}) {
      for (let i = 0; i < n; i++) {
        const a = rand(0, 6.28), v = rand(0.2, 1) * power;
        bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, g: 12, r: rand(3, 9), life: rand(1, 2.4), p: a, tint: tint[i % tint.length] });
      }
    },
    petals(n = 60, colors = ['#f3c0c8', '#fff4e6', '#cbb8f0', '#eaa5b4']) {
      for (let i = 0; i < n; i++) bits.push({ x: rand(0, W), y: rand(-H * 0.7, -10), vx: rand(-20, 20), vy: 60, g: 90, r: rand(5, 10), life: rand(6, 10), p: rand(0, 6.28), spin: rand(-1, 1), petal: colors[i % colors.length] });
    },
    // Lights fly in and spell a word. They start from (sx, sy) or from everywhere.
    write(text, { y = 0.4, max = 640, from = null, n = W < 700 ? 420 : 560 } = {}) {
      const c = document.createElement('canvas'), g = c.getContext('2d');
      const w = Math.min(W * 0.84, max);
      const face = 'px "IM Fell Double Pica", serif';
      g.font = `italic 100${face}`;
      const fs = Math.min(230, (100 * w) / g.measureText(text).width);
      c.width = w + 20; c.height = fs * 1.5;
      g.font = `italic ${fs}${face}`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, c.width / 2, c.height / 2);
      const px = g.getImageData(0, 0, c.width, c.height).data, pts = [];
      const gap = Math.max(2, Math.round(fs / 48));
      for (let yy = 0; yy < c.height; yy += gap) for (let xx = 0; xx < c.width; xx += gap)
        if (px[(yy * Math.floor(c.width) + xx) * 4 + 3] > 128) pts.push([xx, yy]);
      for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(rand(0, i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
      title = { text, y, font: `italic ${fs}${face}`, a: 0, wait: 2.6 };
      glyphs = pts.slice(0, n).map(([a, b], i) => {
        const s = from ? from[i % from.length] : [rand(-40, W + 40), rand(-40, H + 40)];
        return { x: s[0], y: s[1], tx: W / 2 - c.width / 2 + a, ty: H * y - c.height / 2 + b, r: rand(1.8, W < 700 ? 4 : 5.5), a: 0, p: rand(0, 6.28), wait: rand(0, 1.8), pull: rand(1.1, 2.2), tint: i % 5 ? 'cream' : 'blush' };
      });
    },
    scatter() { if (title) { title.leaving = true; title.wait = 0; } for (const g of glyphs) { g.leaving = true; g.vx = rand(-22, 22); g.vy = rand(-34, 6); } },
  };
}
