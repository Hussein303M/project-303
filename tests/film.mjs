// Photographs chosen moments of the film.   npm test            everything
//   node tests/film.mjs iphone 5 12 30      one device, chosen seconds
import { webkit, chromium, devices } from 'playwright';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';
const args = process.argv.slice(2), times = args.filter((a) => !isNaN(a)).map(Number);
const D = { iphone: [webkit, { ...devices['iPhone 14'] }], phone: [chromium, { ...devices['iPhone 14'], defaultBrowserType: undefined }], desktop: [chromium, { viewport: { width: 1440, height: 900 } }] };
const devs = Object.keys(D).filter((d) => args.includes(d));
const T = times.length ? times : [0.8, 2.5, 5, 9, 11.5, 13.5, 16, 19, 22, 25.5, 28.5, 31, 33, 35.8, 39, 41, 43, 46, 49, 51.5, 53, 56, 57.5, 59, 63.5, 68, 72.5, 73.6, 75, 78, 80.5, 82.5, 84.5, 87, 94, 99, 101, 106, 125, 150, 175, 190];
mkdirSync('tests/shots', { recursive: true });
const server = await preview({ preview: { port: 4300 + Math.floor(Math.random() * 500) } }), url = server.resolvedUrls.local[0];
let bad = 0;
await Promise.all((devs.length ? devs : ['iphone', 'desktop']).map(async (d) => {
  const b = await D[d][0].launch(d === 'iphone' ? {} : { args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] }), p = await (await b.newContext(D[d][1])).newPage(), log = [];
  p.on('pageerror', (e) => log.push(e.message)); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|ReadPixels/.test(m.text()) && log.push(m.text().slice(0, 900)));
  await p.goto(`${url}?t=0`); await p.waitForFunction(() => window.__ready, null, { timeout: 25000 }).catch(() => log.push('never became ready'));
  if (!log.includes('never became ready'))
  for (const t of T) { await p.evaluate((t) => new Promise((r) => requestAnimationFrame(() => { window.__show?.(t); requestAnimationFrame(r); })), t); if (t > 103) await p.waitForTimeout(1300); await p.screenshot({ path: `tests/shots/${d}-${t}.png` }); }
  console.log(log.length ? 'x' : 'ok', d, JSON.stringify(await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'), e = g?.getExtension('WEBGL_debug_renderer_info'); return { gpu: e && g.getParameter(e.UNMASKED_RENDERER_WEBGL), ...window.__info?.() }; })), [...new Set(log)].join('\n'));
  bad += log.length; await b.close();
}));
await server.close(); process.exit(bad ? 1 : 0);
