// Plays the journey like a person would, scene by scene, in parallel.
//   npm test                        every scene on iPhone (Safari engine) and desktop
//   npm test -- iphone lucia        one device, one scene
//   npm test -- iphone all full     one unbroken run from Enter to the last screen
//   npm test -- iphone time         natural speed, to measure how long it lasts
// Screenshots land in tests/shots. Needs `npm run build` first.
import { webkit, chromium, devices } from 'playwright';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';
import { cpus } from 'node:os';

const args = process.argv.slice(2);
const TIME = args.includes('time'), FULL = args.includes('full');
const SPEED = TIME ? 1 : FULL ? 5 : 3;
const DEVICES = {
  iphone: [webkit, { ...devices['iPhone 14'] }],
  small: [webkit, { ...devices['iPhone SE'], viewport: { width: 375, height: 553 } }],
  desktop: [chromium, { viewport: { width: 1440, height: 900 } }],
};
const order = ['opening', 'beginning', 'lucia', 'wedding', 'garden', 'lanterns', 'finale'];
const pick = (list, dflt) => { const p = list.filter((x) => args.includes(x)); return p.length ? p : dflt; };
const devs = pick(Object.keys(DEVICES), ['iphone', 'desktop']);
const scenes = pick(order, order);
mkdirSync('tests/shots', { recursive: true });
const server = await preview({ preview: { port: 4700 + Math.floor(Math.random() * 200) } });
const base = server.resolvedUrls.local[0];
const browsers = {};
for (const d of devs) browsers[d] = await DEVICES[d][0].launch();

// What a person does in each scene. `see` waits, `tap` presses, `shot` photographs and checks layout.
const play = {
  async opening(u) { await u.see('.enter.in'); await u.pause(1200); await u.shot('line'); await u.tap('.enter'); },
  async beginning(u) {
    await u.see('.moon.ready'); await u.pause(600); await u.shot('dark');
    await u.drag('.moon', 0, -260);
    await u.see('.isle.beckon'); await u.shot('lit');
    await u.tap('.isle'); await u.pause(1200); await u.shot('island');
    await u.tap('.ship'); await u.see('.whale.in'); await u.pause(2500); await u.shot('whale');
    await u.see('.way.beckon'); await u.pause(1200); await u.shot('door'); await u.tap('.way');
  },
  async lucia(u) {
    await u.see('.folder.in'); await u.pause(1100); await u.shot('folder'); await u.tap('.folder .btn');
    await u.see('.photo'); await u.pause(900); await u.shot('photo0');
    for (let i = 1; i < 4; i++) { await u.tap('.slot .btn:enabled'); await u.pause(1800); await u.shot(`photo${i}`); }
    await u.tap('.slot .btn.in');
    await u.see('.asks');
    await u.pause(800);
    for (let i = 1; i < 4; i++) { await u.tap(`.ask:nth-child(${i})`); await u.pause(1700 / SPEED + 500); await u.shot(`lie${i}`); }
    await u.tap('.slot .btn.in');
    await u.see('.redacted'); await u.pause(800); await u.shot('redacted'); await u.tap('.redacted'); await u.see('.slot .btn.in'); await u.pause(500); await u.shot('who'); await u.tap('.slot .btn.in');
    await u.see('.bench.in'); await u.pause(900); await u.shot('verdict'); await u.tap('.bench .btn'); await u.see('.stamp.huge.in'); await u.pause(300); await u.shot('guilty');
  },
  async wedding(u) {
    await u.see('.ringbox.beckon'); await u.pause(900); await u.shot('box'); await u.tap('.ringbox');
    await u.pause(1800); await u.shot('ring'); await u.see('.foot.in .btn'); await u.pause(900); await u.shot('specs'); await u.tap('.foot.in .btn');
    await u.see('.btn.ghost'); await u.pause(1300); await u.shot('vows'); await u.tap('.btn.ghost');
    await u.pause(900); await u.see('.foot.in .btn.ink'); await u.pause(700); await u.tap('.foot.in .btn.ink');
    await u.pause(900); await u.shot('joy');
    await u.see('.certificate.in'); await u.pause(1100); await u.scribble('.pad'); await u.shot('signed'); await u.tap('.certificate .btn:enabled');
    await u.pause(700); await u.shot('sealed'); await u.see('.keepsake.in'); await u.pause(2600); await u.shot('sweet');
  },
  async garden(u) {
    await u.pause(2500); await u.shot('start');
    for (const k of ['flower', 'star', 'cat', 'jar', 'house', 'crane', 'lily']) {
      await u.bring(`.find.${k}`); await u.tap(`.find.${k}`); await u.pause(1500); await u.shot(k);
    }
    await u.see('.garden.up'); await u.pause(3600); await u.shot('name');
  },
  async lanterns(u) {
    for (let i = 0; i < 4; i++) { await u.see('.lantern.in:not(.lit)'); await u.pause(900); if (!i) await u.shot('unlit'); await u.hold('.lantern.in:not(.lit)', 1700); await u.pause(1700); await u.shot(`lit${i}`); }
    await u.pause(2500); await u.shot('drift');
  },
  async finale(u) {
    await u.see('.letter'); await u.pause(1500); await u.shot('letter');
    await u.page.waitForFunction(() => document.querySelector('.halo.in'), null, { timeout: 150000 }); await u.pause(3500); await u.shot('last');
  },
};

function hands(page, tag, log) {
  const u = {
    page, pause: (ms) => page.waitForTimeout(ms),
    see: (s) => page.waitForSelector(s, { state: 'visible', timeout: 25000 }),
    async point(s) { const el = page.locator(s).first(); await el.waitFor({ state: 'visible', timeout: 25000 }); const b = await el.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; },
    // A real press at real coordinates: fails if something is covering the target.
    async tap(s) {
      const [x, y] = await u.point(s);
      const hit = await page.evaluate(([s, x, y]) => { const t = document.querySelector(s), e = document.elementFromPoint(x, y); return !!t && !!e && (t.contains(e) || e.contains(t) && e.tagName === 'BUTTON'); }, [s, x, y]);
      if (!hit) log.push(`${tag}: ${s} is covered or off screen`);
      await page.mouse.click(x, y);
    },
    async drag(s, dx, dy) { const [x, y] = await u.point(s); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx, y + dy, { steps: 14 }); await page.mouse.up(); },
    async hold(s, ms) { const [x, y] = await u.point(s); await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(ms); await page.mouse.up(); },
    async scribble(s) { const [x, y] = await u.point(s); await page.mouse.move(x - 50, y); await page.mouse.down(); for (let i = 0; i < 24; i++) await page.mouse.move(x - 50 + i * 4, y + Math.sin(i) * 16); await page.mouse.up(); },
    async bring(s) { // pan the garden until the find is comfortably on screen
      const w = page.viewportSize().width;
      for (let i = 0; i < 14; i++) { const [x] = await u.point(s); if (x > w * 0.18 && x < w * 0.82) return; const d = Math.max(-w * 0.7, Math.min(w * 0.7, w / 2 - x)); const sx = d > 0 ? w * 0.12 : w * 0.88, y = page.viewportSize().height * 0.93; await page.mouse.move(sx, y); await page.mouse.down(); await page.mouse.move(sx + d, y, { steps: 8 }); await page.waitForTimeout(80); await page.mouse.up(); await page.waitForTimeout(700); }
      log.push(`${tag}: could not reach ${s}`);
    },
    async shot(name) {
      if (TIME) return;
      await page.screenshot({ path: `tests/shots/${tag}-${name}.png` });
      for (const p of await page.evaluate(() => {
        const bad = [], W = innerWidth, H = innerHeight;
        if (document.documentElement.scrollWidth > W + 1) bad.push('page scrolls sideways');
        for (const e of document.querySelectorAll('.words:not(.out), .btn, .cap, .sheet, .folder, .certificate, .ask, h2, .specs, .enter')) {
          const r = e.getBoundingClientRect(); if (!r.width || getComputedStyle(e).opacity === '0' || e.closest('.out')) continue;
          if (r.left < -8 || r.right > W + 8 || r.top < -8 || r.bottom > H + 8) bad.push(`${e.className || e.tagName} runs off screen (${[r.left, r.top, r.right, r.bottom].map(Math.round)}) of ${W}x${H}`);
          if (e.tagName === 'BUTTON' && r.height < 43) bad.push(`${e.className} is only ${Math.round(r.height)}px tall`);
          if (e.scrollHeight > e.clientHeight + 4 && getComputedStyle(e).overflowY !== 'visible') bad.push(`${e.className} needs scrolling`);
        }
        const text = [...document.querySelectorAll('.words:not(.out), .foot .btn, .specs, .holdhint.in, .lookup')].filter((e) => !e.closest('.out')).map((e) => [e, e.getBoundingClientRect()]);
        text.forEach(([a, r], i) => text.slice(i + 1).forEach(([b, q]) => { if (r.left < q.right - 2 && q.left < r.right - 2 && r.top < q.bottom - 2 && q.top < r.bottom - 2) bad.push(`${a.className} overlaps ${b.className}`); }));
        return bad;
      })) log.push(`${tag}-${name}: ${p}`);
    },
  };
  return u;
}

async function run(dev, scene) {
  const tag = `${dev}-${FULL ? 'full-' : ''}${scene}`, log = [];
  const ctx = await browsers[dev].newContext(DEVICES[dev][1]), page = await ctx.newPage();
  page.on('pageerror', (e) => log.push(`${tag}: ERROR ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && log.push(`${tag}: console ${m.text()}`));
  const t0 = Date.now();
  try {
    await page.goto(`${base}?speed=${SPEED}&scene=${scene}`);
    const u = hands(page, tag, log);
    for (const s of FULL ? order : [scene]) {
      await page.waitForFunction((s) => document.querySelector('#world').dataset.scene === s, s, { timeout: 30000 });
      await play[s](u);
      if (FULL) log.info = [...(log.info ?? []), (await page.evaluate(() => { const a = window.__audio(); return `${a.mood}/${a.ctx}`; }))];
    }
    await page.waitForFunction((s) => { const d = document.querySelector('#world').dataset; return d.done || d.scene !== s; }, FULL ? 'finale' : scene, { timeout: 30000 });
  } catch (e) { log.push(`${tag}: STUCK ${e.message.split('\n')[0]}`); await page.screenshot({ path: `tests/shots/${tag}-STUCK.png` }).catch(() => {}); }
  await ctx.close();
  console.log(`${log.length ? 'x' : 'ok'} ${tag} ${((Date.now() - t0) / 1000).toFixed(0)}s${log.info ? ' music: ' + log.info.join(' > ') : ''}${log.map((l) => '\n    ' + l).join('')}`);
  return log.length;
}

const jobs = devs.flatMap((d) => (FULL ? ['opening'] : scenes).map((s) => [d, s]));
let bad = 0;
await Promise.all(Array.from({ length: Math.max(2, Math.min(5, Math.floor(cpus().length / 2))) }, async () => { while (jobs.length) bad += (await run(...jobs.shift())) ? 1 : 0; }));
await Promise.all(Object.values(browsers).map((b) => b.close()));
await server.close();
process.exit(bad ? 1 : 0);
