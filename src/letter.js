// The letter she ends with. It writes itself word by word and the page follows along;
// she can scroll it herself at any time, and then it waits for her.
import { LETTER } from './words.js';

export function createLetter() {
  const box = document.getElementById('letter'), end = box.querySelector('#again'), words = [];
  let clock = 0;
  for (const text of LETTER) {
    const p = document.createElement('p');
    if (/[\u0600-\u06ff]/.test(text)) { p.lang = 'ar'; p.dir = 'rtl'; }
    for (const t of text.split(' ')) {
      const s = document.createElement('span'); s.textContent = t; p.append(s, ' '); words.push({ s, at: clock });
      clock += (p.dir ? 0.42 : 0.2 + 0.01 * t.length) + (/[.!?]$/.test(t) ? 0.45 : /[,،]$/.test(t) ? 0.16 : 0);
    }
    clock += 0.9; box.insertBefore(p, end);
  }
  let shown = 0, cool = 0, y = 0, hers = false;
  const goal = () => { const s = words[Math.max(0, shown - 1)].s; return Math.max(0, s.offsetTop - box.clientHeight * 0.6); };
  for (const k of ['wheel', 'touchmove', 'keydown', 'pointerdown']) box.addEventListener(k, () => (hers = true), { passive: true });
  return {
    length: clock,
    // t: seconds since the letter began. still: jump straight to the place (for testing)
    set(t, dt, still) {
      const on = t > 0; if (box.classList.contains('on') !== on) { box.classList.toggle('on', on); box.tabIndex = on ? 0 : -1; if (!on) { box.scrollTop = y = 0; hers = false; } }
      while (shown < words.length && words[shown].at < t) words[shown++].s.className = 'new';
      while (shown > 0 && words[shown - 1].at >= t) words[--shown].s.className = '';
      for (; cool < shown && words[cool].at < t - (t > clock ? 2.5 : 2); cool++) words[cool].s.className = 'on'; // the ink dries
      cool = Math.min(cool, shown);
      if (!on || (t > clock + 6 && !still)) return;
      const to = goal();
      if (hers) { y = box.scrollTop; if (Math.abs(to - y) < 40 && t < clock) hers = false; return; } // she has caught up: carry on together
      y = still ? to : y + (to - y) * Math.min(1, dt * 0.9); box.scrollTop = y;
    },
  };
}
