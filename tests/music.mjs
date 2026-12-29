// Listens to each section of the soundtrack in Chrome: is it audible, does it clip,
// does the mute button work, and does a missing song file fall back to the generated music?
import { chromium } from 'playwright';
import { preview } from 'vite';
const server = await preview({ preview: { port: 4950 } }), base = server.resolvedUrls.local[0];
const b = await chromium.launch({ args: ['--autoplay-policy=user-gesture-required'] });
let bad = 0;
await Promise.all([['beginning', 'wonder'], ['lucia', 'sneaky'], ['wedding', 'wonder'], ['garden', 'garden'], ['lanterns', 'quiet'], ['finale', 'finale']].map(async ([scene, mood]) => {
  const p = await b.newPage(), errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript(() => {
    const join = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (to, ...r) {
      if (to instanceof AudioDestinationNode) { const a = this.context.createAnalyser(); a.fftSize = 8192; join.call(this, a); window.__ear = a; }
      return join.call(this, to, ...r);
    };
  });
  await p.goto(`${base}?scene=${scene}`);
  await p.waitForTimeout(500);
  await p.mouse.click(5, 300);
  await p.waitForTimeout(6500);
  const listen = () => p.evaluate(async () => { let peak = 0, sum = 0, n = 0; const d = new Float32Array(8192); for (let i = 0; i < 20; i++) { window.__ear.getFloatTimeDomainData(d); for (const v of d) { peak = Math.max(peak, Math.abs(v)); sum += v * v; n++; } await new Promise((r) => setTimeout(r, 180)); } return { peak: +peak.toFixed(3), rms: +Math.sqrt(sum / n).toFixed(4) }; });
  const on = await listen(), state = await p.evaluate(() => window.__audio());
  await p.click('#music'); await p.waitForTimeout(1500);
  const off = await listen();
  const ok = on.rms > 0.004 && on.peak < 1 && off.peak < 0.002 && !errors.length && state.mood === mood;
  if (!ok) bad++;
  console.log(ok ? 'ok' : 'x', scene, state.mood, state.ctx, 'on', on, 'muted', off, errors.join());
  await p.close();
}));
await b.close(); await server.close(); process.exit(bad ? 1 : 0);
