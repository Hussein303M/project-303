// Small helpers every scene shares: DOM, time, text.
import content from '../content.js';

const params = new URLSearchParams(location.search);
const speed = Math.max(0.1, Number(params.get('speed')) || 1); // ?speed=6 is used by the tests
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const rand = (a, b) => a + Math.random() * (b - a);

// ---- one clock for everything; it stops when the tab is hidden
const subs = new Set();
let last = performance.now();
let elapsed = 0;
function frame(now) {
  const dt = Math.min(0.2, (now - last) / 1000);
  last = now;
  elapsed += dt;
  for (const fn of [...subs]) fn(dt, elapsed);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
export function tick(fn) {
  subs.add(fn);
  return () => subs.delete(fn);
}
export const wait = (ms) => tween(ms, () => {});
export function tween(ms, fn) {
  return new Promise((done) => {
    let t = 0;
    const stop = tick((dt) => {
      t += dt * 1000 * speed;
      const p = ms <= 0 ? 1 : clamp(t / ms);
      fn(p);
      if (p === 1) { stop(); done(); }
    });
  });
}

// ---- DOM
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') el.style.cssText = v;
    else if (v === true) el.setAttribute(k, '');
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  if (tag === 'button') el.addEventListener('click', () => (el.waiting ? el.waiting() : (el.early = true)));
  el.append(...kids.flat().filter((k) => k != null));
  return el;
}
export function art(markup) {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  return t.content.firstElementChild;
}
export const button = (label, cls = 'btn') => h('button', { type: 'button', class: cls }, ...rich(label));
// Resolves on the next tap. A tap made a moment too early still counts.
export const tapped = (el) => new Promise((r) => {
  if (el.early) { el.early = false; return r(); }
  el.waiting = () => { el.waiting = null; r(); };
});
export async function show(parent, el, cls = 'in') {
  parent.append(el);
  void el.offsetWidth;
  el.classList.add(cls);
  return el;
}
export async function drop(el, ms = 500) {
  if (!el?.isConnected) return;
  el.classList.add('out');
  await wait(ms);
  el.remove();
}
export const centre = (el) => {
  const r = el.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2];
};

// ---- text: {name} is filled in, [placeholders] are marked
export const fill = (s) => s.replaceAll('{name}', content.name);
export function rich(s) {
  return fill(s).split(/(\[[^\]]*\])/).filter(Boolean)
    .map((p) => (p[0] === '[' ? h('span', { class: 'todo' }, p.slice(1, -1)) : document.createTextNode(p)));
}
export const readTime = (s) => (1300 + s.split(/\s+/).length * 330) * content.pace;

// Words drift up out of a blur one after the other.
export function words(s, cls = 'line', step = 95) {
  const el = h('p', { class: `${cls} words` });
  let i = 0;
  for (const part of fill(s).split(/(\[[^\]]*\])/).filter(Boolean)) {
    const todo = part[0] === '[';
    for (const w of (todo ? part.slice(1, -1) : part).split(/\s+/).filter(Boolean)) {
      el.append(h('span', { class: todo ? 'w todo' : 'w', style: `animation-delay:${(i++ * step) / speed}ms` }, w), ' ');
    }
  }
  el.revealMs = i * step + 900;
  return el;
}

// A single caption slot; saying something new clears what was there.
export function narrator(stage, place = 'low') {
  const box = h('div', { class: `narrator ${place}`, 'aria-live': 'polite' });
  stage.append(box);
  let turn = 0;
  return {
    box,
    async say(s, { stay = false, cls } = {}) {
      const mine = ++turn;
      for (const old of [...box.children]) drop(old, 450);
      await wait(box.children.length ? 380 : 0);
      if (mine !== turn) return;
      const line = words(s, `line ${cls ?? ''}`);
      box.append(line);
      await wait(line.revealMs * 0.6 + readTime(s) * 0.75);
      if (!stay && mine === turn) await drop(line, 450);
    },
    clear() {
      turn++;
      for (const old of [...box.children]) drop(old, 450);
    },
  };
}

// Repeatable randomness so the landscapes look the same on every visit.
export function seeded(n) {
  return () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;
}
