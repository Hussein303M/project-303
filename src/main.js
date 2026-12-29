import '@fontsource/im-fell-double-pica/latin-400.css';
import '@fontsource/im-fell-double-pica/latin-400-italic.css';
import '@fontsource/courier-prime/latin-400.css';
import '@fontsource/courier-prime/latin-700.css';
import '@fontsource/pinyon-script/latin-400.css';
import './styles/base.css';
import './styles/scenes.css';
import content from './content.js';
import { h, wait, tick, lerp, reduced, fill } from './lib/kit.js';
import { createSky } from './lib/sky.js';
import { createMotes } from './lib/motes.js';
import { createAudio } from './lib/audio.js';
import opening from './scenes/opening.js';
import beginning from './scenes/beginning.js';
import lucia from './scenes/lucia.js';
import wedding from './scenes/wedding.js';
import garden from './scenes/garden.js';
import lanterns from './scenes/lanterns.js';
import finale from './scenes/finale.js';

// The order of the journey. `cut` means the previous world vanishes instantly.
const journey = [
  { id: 'opening', run: opening },
  { id: 'beginning', run: beginning },
  { id: 'lucia', run: lucia, cut: true },
  { id: 'wedding', run: wedding },
  { id: 'garden', run: garden },
  { id: 'lanterns', run: lanterns },
  { id: 'finale', run: finale },
];

const $ = (s) => document.querySelector(s);
const world = $('#world'), veilEl = $('#veil'), music = $('#music');
const sky = createSky($('#sky'));
const motes = createMotes($('#stars'), $('#motes'));
const audio = createAudio();
document.title = fill('For {name}');

// The world leans gently toward the pointer; on a phone it drifts by itself.
const look = { x: 0, y: 0, tx: 0, ty: 0, touch: matchMedia('(pointer: coarse)').matches };
addEventListener('pointermove', (e) => { look.tx = (e.clientX / innerWidth) * 2 - 1; look.ty = (e.clientY / innerHeight) * 2 - 1; });
if (!reduced) tick((dt, t) => {
  const tx = look.touch ? Math.sin(t * 0.23) * 0.7 : look.tx, ty = look.touch ? Math.sin(t * 0.31) * 0.5 : look.ty;
  look.x = lerp(look.x, tx, 1 - Math.exp(-dt * 2.2)); look.y = lerp(look.y, ty, 1 - Math.exp(-dt * 2.2));
  world.style.setProperty('--px', look.x.toFixed(3)); world.style.setProperty('--py', look.y.toFixed(3));
});

function label() {
  const { on } = audio.state;
  music.classList.toggle('off', !on);
  music.setAttribute('aria-label', on ? content.ui.musicOn : content.ui.musicOff);
}
music.addEventListener('click', () => { audio.start(); audio.toggle(); label(); });
label();

async function veil(color, ms = 900) {
  veilEl.style.cssText = `background:${color};transition-duration:${ms}ms`;
  void veilEl.offsetWidth;
  veilEl.style.opacity = 1;
  await wait(ms);
}
function unveil(ms = 1400) { veilEl.style.transitionDuration = `${ms}ms`; veilEl.style.opacity = 0; }

async function begin() {
  // Fonts first, so the very first sentence is never seen in the wrong face.
  await Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 2500))]);
  const want = new URLSearchParams(location.search).get('scene');
  const from = Math.max(0, journey.findIndex((s) => s.id === want));
  if (from > 0) {
    // Jumping straight in still needs one tap before browsers allow sound.
    addEventListener('pointerup', () => { audio.start(); audio.play(audio.wanted ?? 'wonder'); }, { once: true });
    music.hidden = false;
  }
  let stage = null;
  for (const { id, run, cut } of journey.slice(from)) {
    const old = stage, stops = [];
    stage = h('section', { class: `scene ${id}` });
    if (old) {
      if (cut) old.remove();
      else { old.classList.add('leaving'); old.inert = true; wait(1500).then(() => old.remove()); }
    }
    world.append(stage);
    world.dataset.scene = id;
    document.body.classList.remove('light');
    await run({
      stage, sky, motes, veil, unveil, look,
      copy: content[id],
      audio: { ...audio, play: (m, f) => { audio.wanted = m; audio.play(m, f); }, start() { audio.start(); music.hidden = false; } },
      tick: (fn) => { const s = tick(fn); stops.push(s); return s; },
      light: (v) => document.body.classList.toggle('light', v),
    });
    stops.forEach((s) => s());
  }
  world.dataset.done = 'true';
}
window.__audio = () => audio.state; // read by the tests
begin();
