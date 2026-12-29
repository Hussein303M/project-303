import { h, wait, tween, narrator, clamp, lerp, ease, tapped, centre, show } from '../lib/kit.js';
import { ridge, island, boat, whale, door } from '../lib/art.js';

// A sleeping world. She lifts the moon and it wakes up.
export default async function beginning({ stage, copy, sky, motes, audio, veil }) {
  motes.stars(0.7, 0); motes.dust(10, ['lilac']);
  const land = h('div', { class: 'land' },
    h('div', { class: 'far layer', style: '--d:6' }, ridge(11, { base: 0.45, amp: 0.42, rough: 0.9 })),
    h('div', { class: 'mid layer', style: '--d:12' }, ridge(29, { base: 0.36, amp: 0.3, rough: 0.6, trees: 26 })),
    h('div', { class: 'near layer', style: '--d:20' }, ridge(53, { base: 0.2, amp: 0.2, rough: 0.4, trees: 34 })));
  const glitter = h('div', { class: 'glitter' }, ...Array.from({ length: 11 }, (_, i) => h('i', { style: `--i:${i}` })));
  const lake = h('div', { class: 'lake' }, glitter);
  const moon = h('button', { class: 'moon', type: 'button', 'aria-label': copy.moonHint }, h('span'));
  stage.append(moon, land, lake);
  const say = narrator(stage, 'low');
  await wait(1200);
  say.say(copy.dark).then(() => !moon.done && say.say(copy.moonHint, { stay: true }));
  await wait(1600);

  // ---- lifting the moon: drag it, or just tap it
  let lift = 0;
  const set = (v) => { lift = v; stage.style.setProperty('--lift', v.toFixed(4)); sky.mix('night', 'moonrise', ease(v)); };
  set(0);
  moon.classList.add('ready');
  await new Promise((done) => {
    let grab = null, moved = false;
    const finish = async () => {
      if (moon.done) return;
      moon.done = true;
      const at = lift;
      await tween(1500 * (1 - at) + 500, (p) => set(lerp(at, 1, ease(p))));
      done();
    };
    moon.addEventListener('pointerdown', (e) => { grab = { y: e.clientY, lift }; moved = false; moon.setPointerCapture(e.pointerId); });
    moon.addEventListener('pointermove', (e) => {
      if (!grab || moon.done) return;
      const dy = grab.y - e.clientY;
      if (Math.abs(dy) > 6) moved = true;
      set(clamp(grab.lift + dy / (innerHeight * 0.42)));
      if (lift > 0.8) finish();
    });
    const up = () => { if (grab && moved && lift > 0.3) finish(); grab = null; };
    moon.addEventListener('pointerup', up); moon.addEventListener('pointercancel', up);
    moon.addEventListener('click', () => { if (!moved || lift < 0.12) finish(); });
  });
  moon.classList.remove('ready'); moon.tabIndex = -1;
  audio.touch('reveal');
  motes.stars(0.35); motes.dust(30, ['cream', 'blush']);
  await say.say(copy.lit);

  // ---- things drift in, each hiding a small surprise
  const thing = (cls, pic, name) => h('button', { type: 'button', class: `thing ${cls}`, 'aria-label': name }, pic);
  const isle = thing('isle', island(), 'A floating island'), ship = thing('ship', boat(), 'A paper boat');
  show(stage, isle); await wait(500); show(stage, ship);
  const seen = new Set();
  let both; const all = new Promise((r) => (both = r));
  const find = (el, key, n) => el.addEventListener('click', () => {
    if (stage.dataset.over) return;
    el.classList.add('found'); el.classList.remove('beckon'); audio.touch('chime', n); motes.burst(...centre(el), { n: 18 });
    seen.add(key);
    say.say(copy[key]).then(() => seen.size === 2 && both());
  });
  await say.say(copy.explore);
  isle.classList.add('beckon'); ship.classList.add('beckon');
  find(isle, 'island', 1); find(ship, 'boat', 4);
  await Promise.race([all, wait(17000)]);

  // ---- the whale nobody asked for
  const w = h('div', { class: 'whale' }, whale());
  await show(stage, w);
  await wait(2600);
  await say.say(copy.whale);

  // ---- the door
  const way = h('button', { type: 'button', class: 'way', 'aria-label': copy.doorSign }, door(), h('span', { class: 'sign' }, copy.doorSign));
  await show(stage, way);
  audio.touch('chime', 6);
  stage.dataset.over = '1';
  say.say(copy.door, { stay: true });
  await wait(900);
  way.classList.add('beckon');
  await tapped(way);
  say.clear();
  way.classList.add('open'); stage.classList.add('through');
  audio.touch('reveal');
  await wait(900);
  await veil('#fff6e6', 900);
}
