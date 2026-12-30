// Checks the tap, the heartbeat, the two parts of the song (with a stand-in tone, quiet then loud) and the replay.
import { chromium, webkit } from 'playwright';
import { preview } from 'vite';
const server = await preview({ preview: { port: 4950 + Math.floor(Math.random() * 40) } }), url = server.resolvedUrls.local[0];
const rate = 8000, secs = 200, wav = Buffer.alloc(44 + rate * secs * 2);
wav.write('RIFF', 0); wav.writeUInt32LE(36 + rate * secs * 2, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(rate * secs * 2, 40);
for (let i = 0; i < rate * secs; i++) wav.writeInt16LE(Math.sin(i * 0.35) * (i < rate * 60 ? 0.06 : 0.3) * 32767, 44 + i * 2);
async function run(name, kind, song) {
  const b = await kind.launch(kind === chromium ? { args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] } : {}), p = await b.newPage({ viewport: { width: 700, height: 440 } }), log = [];
  p.on('pageerror', (e) => log.push(e.message)); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && /song|audio/i.test(m.text()) && log.push(m.text()));
  if (song) { await p.route('**/*.js', async (r) => { const s = await r.fetch(), t = await s.text(); r.fulfill({ response: s, body: t.replace(/file:(""|``|'')/, 'file:"test.wav"') }); }); await p.route('**/test.wav', (r) => r.fulfill({ body: wav, contentType: 'audio/wav' })); }
  await p.goto(`${url}?speed=3`); await p.waitForFunction(() => window.__ready, null, { timeout: 30000 }); await p.waitForTimeout(1200);
  const waits = await p.evaluate(() => window.__time), shown = await p.evaluate(() => getComputedStyle(document.getElementById('open')).opacity);
  await p.screenshot({ path: `tests/shots/sound-${name}-tap.png` });
  await p.evaluate(() => { window.__l = {}; setInterval(() => { const t = Math.floor(window.__time / 6) * 6; window.__l[t] = Math.max(window.__l[t] ?? 0, window.__loud()); }, 40); });
  await p.click('#open'); await p.waitForFunction(() => window.__time > window.__end + 9, null, { timeout: 80000 }).catch(() => log.push('did not finish'));
  const loud = await p.evaluate(() => Object.entries(window.__l).map(([k, v]) => [+k, v]).sort((a, b) => a[0] - b[0]).map(([k, v]) => `${k}:${v.toFixed(3)}`).join(' '));
  await p.waitForTimeout(1200); await p.screenshot({ path: `tests/shots/sound-${name}-end.png` });
  await p.click('#again', { timeout: 5000 }).catch(() => log.push('no replay')); await p.waitForTimeout(800); const back = await p.evaluate(() => [window.__time, getComputedStyle(document.getElementById('again')).pointerEvents]);
  console.log(log.length ? 'x' : 'ok', name, 'waits at', waits, 'tap shown', shown, '| loudness', loud, '| after replay', back, log.join(' | ')); await b.close();
}
await Promise.all([run('chrome-song', chromium, true), run('safari-heartbeat', webkit, false)]);
await server.close();
