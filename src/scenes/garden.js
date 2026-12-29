import { h, wait, words, show, drop, centre, clamp, lerp, button, tapped, readTime, seeded, reduced } from '../lib/kit.js';
import content from '../content.js';
import { ridge, grass, flower, cat, jar, star, house, lily, crane } from '../lib/art.js';

// Where each find lives: x across the world (0-1), and how it sits.
const PLACES = [
  ['flower', 0.13, flower, 'A closed flower'],
  ['star', 0.265, star, 'A low-hanging star'],
  ['cat', 0.36, cat, 'A sleeping cat'],
  ['jar', 0.5, jar, 'A jar of lights'],
  ['house', 0.63, house, 'A very small house'],
  ['crane', 0.755, crane, 'A paper crane'],
  ['lily', 0.88, lily, 'A flower shaped like a gramophone'],
];
const ENOUGH = 4; // finds before the sky starts calling

export default async function garden({ stage, copy, sky, motes, audio, tick }) {
  sky.go('garden', 3.5); audio.play('garden', 3.5);
  motes.stars(0.75); motes.dust(34, ['gold', 'cream', 'blush']);

  const strip = (cls, depth, ...kids) => h('div', { class: `strip ${cls}`, 'data-depth': depth }, ...kids);
  const r = seeded(404);
  const wild = Array.from({ length: 34 }, (_, i) => {
    const pic = flower(['#cbb8f0', '#f3c0c8', '#e79fb2', '#fbe3c4'][i % 4]);
    return h('span', { class: 'wild', style: `left:${(i / 34) * 100 + r() * 2}%;--s:${(0.5 + r() * 0.7).toFixed(2)};bottom:${(r() * 15 - 3).toFixed(1)}%` }, pic);
  });
  const finds = PLACES.map(([key, x, draw, name]) => h('button', { type: 'button', class: `find ${key} beckon`, style: `left:${x * 100}%`, 'aria-label': name, 'data-key': key }, draw()));
  const main = strip('meadow', 1, ridge(8, { base: 0.5, amp: 0.12, rough: 0.3, w: 2400 }), ...wild, ...finds);
  const strips = [strip('hills', 0.35, ridge(91, { base: 0.5, amp: 0.4, rough: 0.7 })), strip('woods', 0.6, ridge(17, { base: 0.42, amp: 0.24, rough: 0.5, trees: 46, w: 2000 })), main, strip('front', 1.35, grass(5, 2400, 330))];
  const pan = h('div', { class: 'pan' }, strips);
  const lights = h('div', { class: 'tally', 'aria-hidden': 'true' }, PLACES.map(() => h('i')));
  const board = h('div', { class: 'board', 'aria-live': 'polite' });
  stage.append(pan, lights, board);

  // ---- looking around: drag, wheel or arrow keys, with a little momentum
  let pos = 0, goal = 0, v = 0, drag = null, moved = 0;
  const room = () => main.offsetWidth - innerWidth;
  pan.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, id: e.pointerId, t: e.timeStamp }; moved = 0; v = 0; });
  const move = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    drag.x = e.clientX; moved += Math.abs(dx);
    goal = clamp(goal - dx, 0, room());
    const gap = Math.max(8, e.timeStamp - drag.t); drag.t = e.timeStamp;
    v = clamp(lerp(v, (-dx / gap) * 1000, 0.4), -1100, 1100);
  };
  const up = (e) => { if (drag && e.timeStamp - drag.t > 60) v = 0; drag = null; }; // finger stopped first: no glide
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const wheel = (e) => { goal = clamp(goal + e.deltaX + e.deltaY, 0, room()); };
  const keys = (e) => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) goal = clamp(goal + k * innerWidth * 0.3, 0, room()); };
  addEventListener('wheel', wheel, { passive: true }); addEventListener('keydown', keys);
  finds.forEach((f) => f.addEventListener('focus', () => { if (f.matches(':focus-visible')) goal = clamp(f.offsetLeft - innerWidth / 2, 0, room()); }));
  tick((dt) => {
    if (!drag) { goal = clamp(goal + v * dt, 0, room()); v *= Math.exp(-dt * 4); }
    pos = lerp(pos, goal, 1 - Math.exp(-dt * 12));
    for (const s of strips) s.style.transform = `translate3d(${(-pos * s.dataset.depth).toFixed(1)}px,0,0)`;
    // Wildflowers open as she passes.
    for (const w of wild) if (!w.open) { const x = w.offsetLeft - pos; if (x > innerWidth * 0.12 && x < innerWidth * 0.8) { w.open = true; w.classList.add('bloom'); } }
  });

  // ---- finding things
  let card = null, turn = 0, calling = null, finish;
  const over = new Promise((res) => (finish = res));
  const found = [];
  async function read(s, hold) {
    const mine = ++turn;
    if (card) drop(card, 350);
    const el = (card = words(s, 'whisper', 70));
    board.append(el);
    await wait(el.revealMs * 0.6 + readTime(s) * (hold ?? 1));
    if (mine === turn) { await drop(el, 500); if (card === el) card = null; }
  }
  const intro = (async () => {
    await wait(900);
    if (!found.length) await read(copy.intro);
    if (!found.length) await read(copy.hint, 1.5);
  })();
  if (!reduced) wait(3600).then(() => { if (!drag && goal < 5) v = 260; }); // a nudge: the world is wider than the screen
  finds.forEach((f) => f.addEventListener('click', async () => {
    if (moved > 12 || stage.dataset.over) return;
    const key = f.dataset.key, fresh = !f.classList.contains('found');
    f.classList.remove('beckon'); f.classList.add('found');
    const [x, y] = centre(f);
    audio.touch('chime', fresh ? found.length : 3);
    motes.burst(x, y, { n: key === 'jar' && fresh ? 60 : 22, power: key === 'jar' ? 200 : 120, tint: key === 'jar' ? ['gold'] : undefined, up: 30 });
    if (fresh) { found.push(key); lights.children[found.length - 1].classList.add('on'); }
    const reading = read(copy.finds[key]);
    if (found.length >= ENOUGH && !calling) {
      calling = button(copy.enough, 'btn lookup');
      reading.then(async () => { if (stage.dataset.over) return; await show(stage, calling); calling.addEventListener('click', finish, { once: true }); });
    }
    if (found.length === PLACES.length) reading.then(finish);
  }));
  await over;
  await intro.catch(() => {});

  // ---- every light she found goes up and writes her name
  stage.dataset.over = '1';
  if (calling) drop(calling, 400);
  if (card) drop(card, 300);
  pan.inert = true;
  stage.classList.add('up'); sky.go('hers', 3);
  audio.touch('reveal'); motes.stars(1);
  const from = [...lights.children].map(centre);
  await wait(900);
  motes.write(content.name, { y: 0.36, from });
  drop(lights, 600);
  await wait(4200);
  const line = words(copy.sky, 'under', 110);
  stage.append(line);
  await wait(line.revealMs + readTime(copy.sky));
  drop(line, 800); motes.scatter();
  removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
  removeEventListener('wheel', wheel); removeEventListener('keydown', keys);
  await wait(1200);
}
