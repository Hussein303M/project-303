import { h, wait, words, button, tapped, show, drop, rich, fill, tick, lerp, readTime } from '../lib/kit.js';
import { mugshot, hud } from '../lib/art.js';

export default async function lucia({ stage, copy, sky, motes, audio, unveil }) {
  // A hard cut from fairytale to interrogation room.
  sky.go('noir', 0.05); motes.stars(0); motes.dust(0);
  audio.touch('scratch');
  unveil(120);
  const lamp = h('div', { class: 'lamp' }, h('i'));
  stage.append(lamp);
  await wait(700);
  for (const s of copy.interruption) {
    const l = words(s, 'interrupt', 70);
    stage.append(l);
    await wait(l.revealMs * 0.5 + readTime(s) * 0.7);
    await drop(l, 250);
  }
  audio.play('sneaky', 1);
  audio.touch('sting');
  lamp.classList.add('on');
  motes.dust(12, ['cream']);

  // ---- the folder lands on the desk
  const f = copy.folder;
  const open = button(f.open, 'btn dark');
  const folder = h('div', { class: 'folder' }, h('div', { class: 'tab' }, f.number),
    h('div', { class: 'cover' }, h('h2', {}, ...rich(f.title)), h('p', {}, ...rich(f.note)), h('b', { class: 'stamp' }, f.stamp), open));
  await show(stage, folder);
  await wait(420);
  audio.touch('thud'); stage.classList.add('shake');
  await wait(500); stage.classList.remove('shake');
  await tapped(open);
  audio.touch('pop');
  await drop(folder, 500);

  // Each exhibit is a sheet of paper; the button appears once the joke has landed.
  async function sheet(copyPart, ...body) {
    const el = h('article', { class: 'sheet' }, h('header', {}, h('span', {}, copyPart.label), h('h2', {}, ...rich(copyPart.title))), ...body);
    await show(stage, el);
    await wait(500);
    return el;
  }
  async function next(el, label) {
    const b = button(label, 'btn dark');
    const slot = el.querySelector('.slot') ?? el;
    slot.replaceChildren?.(b);
    await wait(20); b.classList.add('in');
    b.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
    await tapped(b);
    audio.touch('pop', 1);
    await drop(el, 450);
  }

  // ---- Exhibit A: enhance
  {
    const c = copy.photo, src = mugshot();
    const canvas = h('canvas', { width: 480, height: 360, role: 'img', 'aria-label': 'A very blurry photo' });
    const g = canvas.getContext('2d'), tiny = document.createElement('canvas');
    const steps = [9, 20, 56, 480];
    const paint = (w) => {
      tiny.width = w; tiny.height = Math.round(w * 0.75);
      const tg = tiny.getContext('2d');
      tg.imageSmoothingEnabled = true; tg.imageSmoothingQuality = 'high';
      tg.drawImage(src, 0, 0, tiny.width, tiny.height);
      g.imageSmoothingEnabled = w > 300;
      g.drawImage(tiny, 0, 0, 480, 360);
    };
    paint(steps[0]);
    const cap = h('p', { class: 'cap', 'aria-live': 'polite' }, ...rich(c.captions[0]));
    const b = button(c.button, 'btn dark in');
    const el = await sheet(c, h('figure', { class: 'photo' }, canvas), cap, h('div', { class: 'slot' }, b));
    for (let i = 1; i < steps.length; i++) {
      await tapped(b);
      b.disabled = true;
      canvas.parentNode.classList.add('scan'); audio.touch('pop', i * 2);
      await wait(650);
      canvas.parentNode.classList.remove('scan');
      paint(steps[i]);
      if (i === steps.length - 1) { hud(g); audio.touch('sting'); b.remove(); }
      cap.replaceChildren(...rich(c.captions[i]));
      cap.classList.remove('bump'); void cap.offsetWidth; cap.classList.add('bump');
      await wait(700);
      b.disabled = false;
    }
    await wait(900);
    await next(el, c.next);
  }

  // ---- Exhibit B: the lie detector
  {
    const c = copy.polygraph;
    const canvas = h('canvas', { class: 'graph', width: 640, height: 220, 'aria-hidden': 'true' });
    const g = canvas.getContext('2d');
    const out = h('p', { class: 'cap', 'aria-live': 'polite' }, ...rich(c.idle));
    const qs = c.questions.map((q) => h('button', { type: 'button', class: 'ask' }, ...rich(q.ask)));
    const el = await sheet(c, h('div', { class: 'machine' }, canvas), out, h('div', { class: 'swap' }, h('div', { class: 'asks' }, qs), h('div', { class: 'slot' })));
    let amp = 0.12, goal = 0.12, acc = 0;
    const trace = Array(160).fill(0);
    const stop = tick((dt, t) => {
      amp = lerp(amp, goal, dt * 5);
      for (acc += dt * 70; acc > 1; acc--) { trace.shift(); trace.push(Math.sin(t * 9) * amp * 0.3 + (Math.random() * 2 - 1) * amp); }
      g.fillStyle = '#f7ecdc'; g.fillRect(0, 0, 640, 220);
      g.strokeStyle = '#d9b9bd'; g.lineWidth = 1; g.beginPath();
      for (let x = (-t * 280) % 32; x < 640; x += 32) { g.moveTo(x, 0); g.lineTo(x, 220); }
      for (let y = 22; y < 220; y += 44) { g.moveTo(0, y); g.lineTo(640, y); }
      g.stroke();
      g.strokeStyle = '#2b2549'; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath();
      trace.forEach((v, i) => g.lineTo(i * 3.8, 110 + v * 100));
      g.stroke();
      g.fillStyle = '#c04f70'; g.beginPath(); g.arc(159 * 3.8, 110 + trace[159] * 100, 7, 0, 7); g.fill();
    });
    const asked = new Set();
    let turn = 0;
    await new Promise((done) => qs.forEach((b, i) => b.addEventListener('click', async () => {
      const q = c.questions[i], mine = ++turn;
      asked.add(i); b.classList.add('asked');
      out.replaceChildren(h('em', {}, ...rich(q.answer)));
      goal = q.calm ? 0 : 1; audio.touch(q.calm ? 'chime' : 'pop', 2);
      el.classList.toggle('panic', !q.calm);
      await wait(1100);
      if (mine === turn) out.append(h('br'), h('strong', { class: q.calm ? 'true' : '' }, ...rich(q.result)));
      if (mine === turn && !q.calm) audio.touch('thud');
      await wait(1500);
      if (mine === turn) { el.classList.remove('panic'); if (!q.calm) goal = 0.12; if (asked.size === qs.length) done(); }
    })));
    el.querySelector('.asks').inert = true; el.querySelector('.swap').classList.add('done');
    await next(el, c.next);
    stop();
  }

  // ---- Exhibit C: a statement
  {
    const c = copy.statement;
    const bar = h('button', { type: 'button', class: 'redacted', 'aria-label': c.hint }, h('span', { 'aria-hidden': 'true' }, ...rich(c.reveal)));
    const cap = h('p', { class: 'cap' }, c.hint);
    const el = await sheet(c, h('p', { class: 'typed' }, ...rich(c.intro)), bar, cap, h('div', { class: 'slot' }));
    await tapped(bar);
    bar.disabled = true; bar.classList.add('bare'); bar.setAttribute('aria-label', fill(c.reveal)); audio.touch('sting');
    cap.textContent = '';
    await wait(1700);
    cap.replaceChildren(...rich(c.after));
    await wait(900);
    await next(el, c.next);
  }

  // ---- the verdict
  const v = copy.verdict;
  const opts = v.options.map((o) => button(o, 'btn dark in'));
  const bench = h('div', { class: 'bench' }, h('h2', {}, ...rich(v.title)), h('div', { class: 'opts' }, opts));
  await show(stage, bench);
  await Promise.race(opts.map(tapped));
  bench.querySelector('.opts').inert = true;
  const stamp = h('b', { class: 'stamp huge' }, v.stamp);
  await show(stage, stamp);
  await wait(180);
  audio.touch('thud'); audio.touch('sting'); stage.classList.add('shake');
  await wait(1500);
  drop(bench, 400); await drop(stamp, 400);
  lamp.classList.remove('on');
  for (const s of v.sentence) {
    const l = words(s, 'interrupt', 80);
    stage.append(l);
    await wait(l.revealMs * 0.5 + readTime(s) * 0.7);
    await drop(l, 300);
  }
}
