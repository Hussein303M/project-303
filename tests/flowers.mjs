// Portraits of one flower of each kind, closed to open, straight on and from the side.
//   node tests/flowers.mjs            every kind, saved as tests/shots/flowers.png
import { chromium } from 'playwright';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';
mkdirSync('tests/shots', { recursive: true });
const server = await preview({ preview: { port: 4300 + Math.floor(Math.random() * 500) } }), url = server.resolvedUrls.local[0];
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] }), p = await b.newPage({ viewport: { width: 340, height: 340 } }), log = [];
p.on('pageerror', (e) => log.push(e.message)); p.on('console', (m) => m.type() === 'error' && log.push(m.text().slice(0, 900)));
await p.goto(`${url}?t=0`); await p.waitForFunction(() => window.__ready, null, { timeout: 25000 });
const kinds = process.argv.slice(2).length ? process.argv.slice(2) : ['peony', 'ranunculus', 'tulip', 'lisianthus', 'gyp', 'eucalyptus'], rows = [];
for (const kind of kinds) {
  const f = await p.evaluate((k) => { const q = window.__plants.filter((q) => q.kind === k && q.id), f = q.toSorted((a, b) => b.d.z - a.d.z)[0]; return { t: f.tBloom, bl: f.bloom, a: f.pA.toArray(), d: f.dA.toArray(), s: f.scale }; }, kind);
  const az = (Math.atan2(f.d[0], f.d[2]) * 180) / Math.PI, el = (Math.asin(f.d[1]) * 180) / Math.PI, r = kind === 'eucalyptus' ? 3 : 2.4;
  const c = f.a.map((v, i) => v + f.d[i] * ({ tulip: 0.35, gyp: 0.2 }[kind] ?? 0.08)), at = { x: c[0], y: c[1], z: c[2], r, w: 0.1, aside: 0 }, shots = [];
  for (const [k, view] of [[0, 20], [0.35, 20], [0.6, 20], [1, 20], [1, 50], [1, el]]) {
    await p.evaluate(([t, v]) => new Promise((r) => requestAnimationFrame(() => { window.__show(t, v); requestAnimationFrame(r); })), [Math.min(26.4, f.t + f.bl * k), { ...at, az, el: view }]);
    shots.push((await p.screenshot()).toString('base64'));
  }
  rows.push(shots);
}
await p.goto('about:blank'); await p.setViewportSize({ width: 2040, height: rows.length * 340 });
await p.setContent(`<body style="margin:0;font-size:0">${rows.flat().map((s) => `<img src="data:image/png;base64,${s}">`).join('')}`);
await p.screenshot({ path: 'tests/shots/flowers.png' });
console.log(log.length ? 'x ' + [...new Set(log)].join('\n') : 'ok'); await b.close(); await server.close(); process.exit(log.length ? 1 : 0);
