import { h, wait, tween, words, show, drop, centre, clamp, readTime, narrator, ease } from '../lib/kit.js';
import { ridge, lantern } from '../lib/art.js';

// Quiet water. One lantern at a time, one memory at a time.
export default async function lanterns({ stage, copy, sky, motes, audio, tick }) {
  sky.go('water', 4); audio.play('quiet', 4);
  motes.stars(0.5); motes.dust(6, ['cream']);
  stage.append(h('div', { class: 'shore layer', style: '--d:5' }, ridge(37, { base: 0.3, amp: 0.3, rough: 0.5 })), h('div', { class: 'still' }));
  const say = narrator(stage, 'high');
  await wait(1600);
  await say.say(copy.intro);

  const n = copy.memories.length;
  for (const [i, memory] of copy.memories.entries()) {
    const lamp = h('button', { type: 'button', class: 'lantern', 'aria-label': copy.hint }, h('span', { class: 'aura' }), lantern(), h('span', { class: 'mirror' }, lantern()));
    const hint = h('p', { class: 'holdhint' }, copy.hint);
    await show(stage, lamp);
    if (i < 2) show(stage, hint);
    let heat = 0, held = false, lit = false;
    await new Promise((done) => {
      const stop = tick((dt) => {
        heat = clamp(heat + (held ? dt / 1.1 : -dt * 0.7));
        lamp.style.setProperty('--heat', heat.toFixed(3));
        if (heat === 1 && !lit) { lit = true; stop(); done(); }
      });
      lamp.addEventListener('pointerdown', (e) => { held = true; lamp.setPointerCapture(e.pointerId); audio.touch('pop', -4); });
      for (const k of ['pointerup', 'pointercancel']) lamp.addEventListener(k, () => (held = false));
      lamp.addEventListener('contextmenu', (e) => e.preventDefault());
      lamp.addEventListener('click', (e) => { if (e.detail === 0) held = true; }); // keyboard
    });
    drop(hint, 400);
    lamp.classList.add('lit'); lamp.inert = true;
    audio.touch('chime', i); motes.burst(...centre(lamp), { n: 12, power: 70, tint: ['gold'], up: 30 });
    motes.dust(8 + i * 5, ['gold', 'cream']);
    const text = words(memory, 'memory', 130);
    stage.append(text);
    await wait(text.revealMs * 0.7 + readTime(memory) * 1.05);
    drop(text, 900);
    // It drifts out to join the others.
    const spot = n > 1 ? (i / (n - 1) - 0.5) * 2 : 0;
    lamp.classList.add('away');
    tween(3400, (p) => { const e = ease(p); lamp.style.transform = `translate(calc(-50% + ${spot * 32 * e}vw), ${-e * (17 + (i % 2) * 2.5)}vh) scale(${1 - e * 0.79})`; });
    await wait(1500);
  }
  await wait(1200);
  await say.say(copy.outro);
  stage.classList.add('dim');
  await wait(900);
}
