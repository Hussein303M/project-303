import { h, wait, tween, words, button, tapped, show, drop, rich, narrator, centre, ease, readTime } from '../lib/kit.js';
import content from '../content.js';
import { ring, pigeon, snail, arch } from '../lib/art.js';

export default async function wedding({ stage, copy, sky, motes, audio, light }) {
  sky.go('night', 2); motes.dust(14, ['blush', 'cream']); motes.stars(0.3);
  audio.play('wonder', 2);

  // ---- the box
  const jewel = ring();
  const box = h('button', { type: 'button', class: 'ringbox', 'aria-label': copy.boxHint },
    h('span', { class: 'rays' }), h('span', { class: 'lid' }, h('i', { class: 'outer' }), h('i', { class: 'inner' })),
    h('span', { class: 'jewel' }, jewel), h('span', { class: 'base' }));
  await show(stage, box);
  await wait(900);
  const say = narrator(stage, 'low');
  say.say(copy.boxHint, { stay: true });
  box.classList.add('beckon');
  await tapped(box);
  box.classList.remove('beckon'); box.disabled = true;
  say.clear();
  box.classList.add('open');
  audio.touch('reveal'); motes.burst(...centre(box), { n: 40, power: 190, up: 50 });
  await wait(1900);
  await say.say(copy.gasp);
  audio.play('wedding', 1.2);
  const specs = h('dl', { class: 'specs' }, copy.specs.map(([k, v]) => h('div', {}, h('dt', {}, ...rich(k)), h('dd', {}, ...rich(v)))));
  stage.append(specs);
  for (const row of specs.children) { await wait(650); row.classList.add('in'); audio.touch('pop', 3); }
  await wait(900);
  const go = button(copy.toCeremony, 'btn');
  await show(stage, h('div', { class: 'foot' }, go));
  await tapped(go);
  drop(go.parentNode, 400); drop(specs, 400); drop(box, 700);

  // ---- the ceremony
  sky.go('chapel', 2.2); light(true); motes.stars(0); motes.dust(18, ['blush', 'cream']);
  const officiant = h('div', { class: 'officiant' }, pigeon());
  const held = ring('ring held');
  const venue = h('div', { class: 'venue' }, arch(), officiant, h('div', { class: 'guest' }, snail()), held);
  await wait(500);
  await show(stage, venue);
  await wait(1300);
  const speak = async (s, stay) => { officiant.classList.add('talk'); const p = say.say(s, { stay }); wait(900).then(() => officiant.classList.remove('talk')); await p; };
  for (const s of copy.officiant) await speak(s);
  let sure = false;
  while (!sure) {
    speak(copy.question, true);
    await wait(1300);
    const yes = button(copy.yes, 'btn ink'), no = button(copy.doubt, 'btn ghost');
    const foot = await show(stage, h('div', { class: 'foot' }, yes, venue.dataset.doubted ? null : no));
    sure = (await Promise.race([tapped(yes).then(() => 'yes'), tapped(no).then(() => 'no')])) === 'yes';
    await drop(foot, 350);
    if (!sure) { venue.dataset.doubted = '1'; held.classList.add('wobble'); await speak(copy.doubtReply); }
  }
  audio.touch('reveal'); motes.petals(80); venue.classList.add('joy');
  await speak(copy.pronounced);

  // ---- the paperwork
  venue.classList.add('back');
  const c = copy.certificate;
  const pad = h('canvas', { class: 'pad', role: 'img', 'aria-label': c.sign });
  const ghost = h('span', { class: 'signhint' }, c.sign);
  const done = button(c.button, 'btn ink');
  done.disabled = true;
  const paper = h('article', { class: 'certificate' }, h('h2', {}, c.title), h('p', {}, ...rich(c.body)),
    h('div', { class: 'signs' }, h('div', { class: 'sign' }, pad, ghost, h('small', {}, content.name)), h('div', { class: 'sign' }, h('span', { class: 'auto' }, ...rich(content.from)), h('small', {}, 'The accused'))),
    h('small', { class: 'fine' }, ...rich(c.fineprint)), done);
  await show(stage, paper);
  await wait(400);
  const d = Math.min(devicePixelRatio || 1, 2), g = pad.getContext('2d');
  pad.width = pad.clientWidth * d; pad.height = pad.clientHeight * d;
  g.scale(d, d); g.lineWidth = 2.4; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#2b2549';
  let pen = null, ink = 0;
  const at = (e) => { const r = pad.getBoundingClientRect(); return [((e.clientX - r.left) * pad.clientWidth) / r.width, ((e.clientY - r.top) * pad.clientHeight) / r.height]; };
  pad.addEventListener('pointerdown', (e) => { pad.setPointerCapture(e.pointerId); pen = at(e); ghost.classList.add('gone'); });
  pad.addEventListener('pointermove', (e) => {
    if (!pen) return;
    const p = at(e);
    g.beginPath(); g.moveTo(...pen); g.lineTo(...p); g.stroke();
    ink += Math.hypot(p[0] - pen[0], p[1] - pen[1]); pen = p;
    if (ink > 40) done.disabled = false;
  });
  for (const k of ['pointerup', 'pointercancel']) pad.addEventListener(k, () => (pen = null));
  // Can't draw (keyboard, assistive tech)? Then the button signs for her.
  wait(7000).then(() => { done.disabled = false; });
  await tapped(done);
  if (ink < 40) { ghost.classList.add('gone'); g.font = '30px "Pinyon Script"'; g.textAlign = 'center'; g.fillStyle = '#2b2549'; g.fillText(content.name, pad.clientWidth / 2, pad.clientHeight * 0.72); }
  done.classList.add('spent');
  paper.append(h('b', { class: 'seal' }, h('span', {}, c.seal)));
  audio.touch('thud');
  await wait(300);
  motes.petals(50); audio.touch('reveal');
  await wait(2400);

  // ---- and then, unexpectedly, it means something
  drop(paper, 900); drop(venue, 1200);
  audio.play('quiet', 3); sky.go('night', 1.8); light(false); motes.stars(0.6);
  await wait(2000);
  const keep = h('div', { class: 'keepsake' }, ring());
  await show(stage, keep);
  await wait(1200);
  for (const s of copy.sweet) await say.say(s, { cls: 'big' });
  // The ring rises into the sky. It will be back.
  audio.touch('reveal');
  await tween(1800, (p) => { keep.style.transform = `translate(-50%,${-ease(p) * 70}vh) scale(${1 - ease(p) * 0.85})`; });
  motes.burst(innerWidth / 2, innerHeight * 0.06, { n: 16, power: 80 });
}
