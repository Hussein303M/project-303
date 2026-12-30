// Plays the film for real (not frozen) and reports smoothness.  node tests/live.mjs [seconds]
import { chromium, webkit, devices } from 'playwright';
import { preview } from 'vite';
const secs = Number(process.argv[2]) || 0, server = await preview({ preview: { port: 4850 + Math.floor(Math.random() * 90) } }), url = server.resolvedUrls.local[0];
const gpu = { args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] };
async function play(name, kind, opts, speed) {
  const b = await kind.launch(kind === chromium ? gpu : {}), p = await (await b.newContext(opts)).newPage(), log = [];
  p.on('pageerror', (e) => log.push(e.message)); p.on('console', (m) => m.type() === 'error' && log.push(m.text().slice(0, 300)));
  const t0 = Date.now(); await p.goto(`${url}?speed=${speed}`); await p.waitForFunction(() => window.__ready, null, { timeout: 30000 }); await p.click('#open'); const ready = Date.now() - t0;
  await p.evaluate(() => { window.__f = []; let l = performance.now(); (function f(n) { window.__f.push([window.__time, n - l]); l = n; requestAnimationFrame(f); })(l); });
  await p.waitForFunction((e) => window.__time > (e || window.__end + 1), secs, { timeout: 75000, polling: 500 }).catch(() => log.push('did not finish'));
  const f = await p.evaluate(() => { const by = {}; for (const [t, d] of window.__f.slice(5)) (by[Math.floor(t / 9) * 9] ??= []).push(d); return Object.entries(by).map(([k, v]) => `${k}s:${Math.round(1000 / (v.reduce((a, b) => a + b) / v.length))}`).join(' '); });
  console.log(log.length ? 'x' : 'ok', name, `ready ${ready}ms`, 'fps by moment', f, JSON.stringify(await p.evaluate(() => ({ ratio: window.__info().ratio, said: document.getElementById('said').textContent, sideways: document.documentElement.scrollWidth > innerWidth }))), log.join(' | '));
  await p.screenshot({ path: `tests/shots/live-${name}.png` }); await b.close();
}
const who = process.argv[3] ?? 'desktop';
if (who === 'desktop') await play(who, chromium, { viewport: { width: 1440, height: 900 } }, secs ? 2 : 3);
else await play(who, webkit, { ...devices['iPhone 14'] }, secs ? 2 : 3);
await server.close();
