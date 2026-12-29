// Hand-drawn (in code) artwork.
import { art, seeded } from './kit.js';
let uid = 0;
const id = (n) => `${n}${++uid}`;

// ---- the plastic ring, the running joke that survives to the last screen
export function ring(cls = 'ring') {
  const a = id('a'), b = id('b'), c = id('c');
  return art(`<svg class="${cls}" viewBox="0 0 200 240" aria-hidden="true">
    <defs>
      <linearGradient id="${a}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffdfe3"/><stop offset=".35" stop-color="#f0a3b4"/><stop offset=".7" stop-color="#d97c98"/><stop offset="1" stop-color="#f7bcc8"/></linearGradient>
      <linearGradient id="${b}" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#f4ecff"/><stop offset=".5" stop-color="#b79be8"/><stop offset="1" stop-color="#8468c4"/></linearGradient>
      <radialGradient id="${c}"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    </defs>
    <circle cx="100" cy="158" r="58" fill="none" stroke="url(#${a})" stroke-width="19"/>
    <circle cx="100" cy="158" r="67" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.5"/>
    <path d="M50 178a54 54 0 0 1 8-58" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="5" stroke-linecap="round"/>
    <path d="M139 203a58 58 0 0 0 15-20" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M97 206h6v20h-6z" fill="#c96f8c" opacity=".55"/>
    <path d="M72 98h56l-9 18H81z" fill="url(#${a})"/>
    <path d="M62 44h76l24 28-62 50L38 72z" fill="url(#${b})" stroke="#efe5ff" stroke-width="2" stroke-linejoin="round"/>
    <path d="M62 44l18 28 20-28 20 28 18-28M38 72h124M80 72l20 50 20-50" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M62 44l18 28H38z" fill="#fff" opacity=".45"/>
    <circle cx="70" cy="54" r="19" fill="url(#${c})" class="glint"/>
  </svg>`);
}

export const pigeon = () => art(`<svg class="pigeon" viewBox="0 0 160 190" aria-hidden="true">
  <path d="M70 170v14m-9 0h18M96 170v14m-9 0h18" stroke="#d98a86" stroke-width="5" stroke-linecap="round" fill="none"/>
  <path d="M112 118c22 8 34 26 42 46-20-2-40-8-52-22z" fill="#5d5680"/>
  <path d="M52 62c-14 26-22 50-14 76 8 24 34 36 56 32 26-4 36-28 30-52-6-26-26-36-30-60z" fill="#8f86b4"/>
  <path d="M84 104c22 0 42 16 48 40-20 14-46 10-54-8-4-12-2-22 6-32z" fill="#6f6798"/>
  <path d="M90 118c14 2 26 12 32 24M86 130c12 2 20 8 26 16" stroke="#8f86b4" stroke-width="3" fill="none" stroke-linecap="round"/>
  <g class="pigeon-head">
    <path d="M46 68c2 12 24 20 50 6l-2-18-44-4z" fill="#6fa39b"/><path d="M47 62c10 10 30 12 47 2" stroke="#b98bc0" stroke-width="5" fill="none"/>
    <circle cx="70" cy="42" r="26" fill="#8f86b4"/>
    <path d="M46 42L24 50l22 6z" fill="#e6b27e"/><ellipse cx="47" cy="42" rx="5" ry="4" fill="#fbeedd"/>
    <circle cx="62" cy="36" r="7" fill="#fbeedd"/><circle cx="60.5" cy="36" r="3.6" fill="#1b1838"/>
    <path d="M52 18h38l-4-14H58z" fill="#1b1838"/><path d="M46 19h50" stroke="#1b1838" stroke-width="5" stroke-linecap="round"/>
  </g>
  <path d="M56 84l16 8 16-9v17l-16-6-16 7z" fill="#fbeedd"/><circle cx="72" cy="92" r="4" fill="#d97c98"/>
</svg>`);

export const snail = () => art(`<svg class="snail" viewBox="0 0 120 80" aria-hidden="true">
  <path d="M14 70c-8 0-8-10 2-10h30c20 0 40 4 56-26 6-8 14-2 12 6-6 24-22 30-40 30z" fill="#d8b6a6"/>
  <path d="M104 34l-6-18M110 34l4-18" stroke="#d8b6a6" stroke-width="3" stroke-linecap="round"/><circle cx="98" cy="15" r="3" fill="#1b1838"/><circle cx="114" cy="15" r="3" fill="#1b1838"/>
  <circle cx="52" cy="40" r="26" fill="#a68fce"/><path d="M52 40c0-6 9-5 9 2 0 10-16 11-18-1-1-14 20-20 27-5" fill="none" stroke="#fbeedd" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M98 50l8 4 8-5v10l-8-4-7 4z" fill="#d97c98"/>
</svg>`);

export function arch() {
  const r = seeded(77);
  let blooms = '';
  for (let i = 0; i < 74; i++) {
    const t = i / 73, a = Math.PI * t;
    const side = t < 0.24 ? 0 : t > 0.76 ? 2 : 1;
    const x = side === 1 ? 200 - 140 * Math.cos((Math.PI * (t - 0.24)) / 0.52) : side === 0 ? 60 : 340;
    const y = side === 1 ? 170 - 130 * Math.sin((Math.PI * (t - 0.24)) / 0.52) : side === 0 ? 420 - (t / 0.24) * 250 : 170 + ((t - 0.76) / 0.24) * 250;
    const s = 6 + r() * 11, c = ['#f3c0c8', '#fff7ec', '#cbb8f0', '#e79fb2'][Math.floor(r() * 4)];
    const cx = x + (r() - 0.5) * 26, cy = y + (r() - 0.5) * 26;
    blooms += `<ellipse cx="${cx + s}" cy="${cy}" rx="${s}" ry="${s * 0.4}" transform="rotate(${a * 60 + r() * 180} ${cx} ${cy})" fill="#8ba58f" opacity=".75"/>`;
    for (let k = 0; k < 5; k++) blooms += `<circle cx="${cx + Math.cos(k * 1.257) * s * 0.5}" cy="${cy + Math.sin(k * 1.257) * s * 0.5}" r="${s * 0.52}" fill="${c}"/>`;
    blooms += `<circle cx="${cx}" cy="${cy}" r="${s * 0.24}" fill="#e9b46f"/>`;
  }
  return art(`<svg class="arch" viewBox="0 0 400 430" aria-hidden="true"><path d="M60 430V170a140 130 0 0 1 280 0v260" fill="none" stroke="#fffaf2" stroke-width="9"/>${blooms}</svg>`);
}

// ---- landscapes
export function ridge(seed, { base = 0.5, amp = 0.3, rough = 0.5, trees = 0, fill = 'currentColor', w = 1600, hgt = 400 } = {}) {
  const r = seeded(seed), ph = [r() * 6, r() * 6, r() * 6, r() * 6];
  const y = (x) => hgt * (1 - base) - hgt * amp * (Math.sin(x * 0.0042 + ph[0]) * 0.5 + Math.sin(x * 0.0093 + ph[1]) * 0.3 * (0.5 + rough) + Math.sin(x * 0.023 + ph[2]) * 0.14 * rough + Math.sin(x * 0.061 + ph[3]) * 0.05 * rough);
  let d = `M0 ${hgt}`;
  for (let x = 0; x <= w; x += 8) d += `L${x} ${y(x).toFixed(1)}`;
  let t = '';
  for (let i = 0; i < trees; i++) {
    const x = r() * w, s = 14 + r() * 34, b = y(x) + 4;
    t += r() < 0.55
      ? `M${x} ${b - s * 2.4}q${s * 0.42} ${s * 1.3} ${s * 0.32} ${s * 2.4}h${-s * 0.64}q${-s * 0.1} ${-s * 1.1} ${s * 0.32} ${-s * 2.4}z`
      : `M${x - 1.5} ${b}v${-s}a${s * 0.5} ${s * 0.6} 0 1 1 3 0v${s}z`;
  }
  return art(`<svg class="ridge" viewBox="0 0 ${w} ${hgt}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}L${w} ${hgt}Z${t}" fill="${fill}"/></svg>`);
}

export function grass(seed, w = 1600, n = 260, hgt = 130, fill = 'currentColor') {
  const r = seeded(seed);
  let d = '';
  for (let i = 0; i < n; i++) {
    const x = r() * w, g = hgt * (0.3 + r() * 0.65), lean = (r() - 0.5) * 46;
    d += `M${(x - 3).toFixed(1)} ${hgt}q${(lean * 0.2).toFixed(1)} ${(-g * 0.6).toFixed(1)} ${lean.toFixed(1)} ${(-g).toFixed(1)}q${(-lean * 0.5 + 3).toFixed(1)} ${(g * 0.5).toFixed(1)} ${(6 - lean).toFixed(1)} ${g.toFixed(1)}z`;
  }
  return art(`<svg class="grass" viewBox="0 0 ${w} ${hgt}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="${fill}"/></svg>`);
}

export const island = () => { const g = id('i'), t = id('t'); return art(`<svg viewBox="0 0 240 230" aria-hidden="true">
  <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a5a94"/><stop offset="1" stop-color="#2b2653"/></linearGradient>
  <linearGradient id="${t}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6cdd2"/><stop offset="1" stop-color="#a987cf"/></linearGradient></defs>
  <path d="M22 132c30-12 160-14 198 0-8 26-40 34-56 52-14 16-28 40-42 40-16 0-24-30-42-46-20-16-50-20-58-46z" fill="url(#${g})"/>
  <path d="M70 160l12 26M150 156l-14 34M112 164l4 38" stroke="#8a78b6" stroke-opacity=".5" stroke-width="2" fill="none"/>
  <path d="M18 132c30-20 170-20 206 0-34 12-172 12-206 0z" fill="#9a86c4"/>
  <path d="M84 128c2-30-4-40 2-66h8c-2 24 4 40 4 66z" fill="#4a3f74"/>
  <path d="M88 14c22-8 42 8 38 26 18 8 14 34-8 34-10 14-34 12-42 2-20 6-36-14-24-30-4-20 18-36 36-32z" fill="url(#${t})"/>
  <path d="M66 34c8-10 20-12 30-8M58 56c4 10 12 12 20 10" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round" fill="none"/>
  <path d="M146 96h42v34h-42z" fill="#fbeedd"/><path d="M140 98l27-26 27 26z" fill="#c77c98"/><path d="M178 72h7v16h-7z" fill="#a8627f"/>
  <path class="lit-window" d="M152 104h11v11h-11zM171 104h11v11h-11z" fill="#4a3f74"/><path d="M161 118h11v12h-11z" fill="#6a5a94"/>
</svg>`); };

export const boat = () => art(`<svg viewBox="0 0 140 90" aria-hidden="true"><path d="M70 6l34 50H36z" fill="#fff7ec"/><path d="M70 6l34 50H70z" fill="#e5cdd6"/><path d="M8 48l28 8h68l28-8-24 34H32z" fill="#fbeedd"/><path d="M70 56h34l28-8-24 34H70z" fill="#dcc0d0"/></svg>`);

export const whale = () => {
  const p = [[30, 92], [70, 60], [130, 44], [200, 50], [262, 74], [312, 70], [352, 34], [346, 74], [372, 92], [318, 92], [250, 122], [170, 138], [90, 130]];
  const line = p.map((q, i) => `${i ? 'L' : 'M'}${q}`).join('') + 'Z';
  return art(`<svg viewBox="0 0 400 170" aria-hidden="true"><path class="whale-line" pathLength="1" d="${line}M130 134L112 160 152 137M44 104L100 108" fill="#cbb8f018" stroke="#d9cbf5" stroke-width="1.3" stroke-linejoin="round"/>${p.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 2.6 : 4}" fill="#fff7ec"/>`).join('')}<circle cx="84" cy="88" r="3.5" fill="#fff"/></svg>`);
};

export const door = () => { const g = id('d'); return art(`<svg viewBox="0 0 160 260" aria-hidden="true">
  <defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffe9c9"/><stop offset="1" stop-color="#fff9ee"/></linearGradient></defs>
  <path d="M14 258V84a66 66 0 0 1 132 0v174z" fill="#2a2450"/><path d="M26 258V86a54 54 0 0 1 108 0v172z" fill="url(#${g})"/>
  <g class="door-leaf"><path d="M26 258V86a54 54 0 0 1 108 0v172z" fill="#7d68ab"/><path d="M40 150V90a40 40 0 0 1 80 0v60zM40 164h80v80H40z" fill="none" stroke="#a894d2" stroke-width="3"/><circle cx="116" cy="170" r="5" fill="#ffd9a0"/></g></svg>`); };

export const lantern = () => { const g = id('l'), k = id('k'); return art(`<svg viewBox="0 0 160 210" aria-hidden="true">
  <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9b7ae"/><stop offset=".6" stop-color="#ffd9a6"/><stop offset="1" stop-color="#fff1d6"/></linearGradient>
  <radialGradient id="${k}" cx=".5" cy=".75" r=".6"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#ffc98a" stop-opacity="0"/></radialGradient></defs>
  <path d="M34 34C48 8 112 8 126 34l12 126c-20 16-96 16-116 0z" fill="#4c4270"/>
  <g class="lantern-light"><path d="M34 34C48 8 112 8 126 34l12 126c-20 16-96 16-116 0z" fill="url(#${g})"/><path d="M34 34C48 8 112 8 126 34l12 126c-20 16-96 16-116 0z" fill="url(#${k})"/></g>
  <path d="M60 18L52 170M100 18l8 152" stroke="#2a2450" stroke-opacity=".22" stroke-width="2"/><path d="M22 160c20 16 96 16 116 0v8c-20 16-96 16-116 0z" fill="#3a3160"/>
</svg>`); };

// ---- garden finds
export function flower(petal = '#f0b9c6', heart = '#ffd9a0') {
  const g = id('f');
  let p = '';
  for (let i = 0; i < 8; i++) p += `<path class="petal" style="--a:${i * 45}deg;--d:${i * 45 > 180 ? i * 45 - 360 : i * 45}" d="M100 92C76 70 80 28 100 12c20 16 24 58 0 80z" fill="url(#${g})"/>`;
  return art(`<svg viewBox="0 0 200 300" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff4ec"/><stop offset="1" stop-color="${petal}"/></linearGradient></defs>
  <path d="M100 92c-6 70 10 130 0 208" stroke="#6d8f86" stroke-width="6" fill="none"/><path d="M100 214c-40-4-54-30-56-46 30 0 52 16 56 46zM102 244c36-6 48-26 50-44-28 2-46 18-50 44z" fill="#6d8f86"/>
  <g class="petals">${p}<circle cx="100" cy="92" r="12" fill="${heart}"/></g></svg>`);
}
export const cat = () => art(`<svg viewBox="0 0 220 130" aria-hidden="true"><path class="cat-tail" d="M176 104c40 4 40-34 20-38" stroke="#2b2549" stroke-width="13" stroke-linecap="round" fill="none"/>
  <path d="M34 116c-10-50 40-74 88-68 48 4 72 36 64 68z" fill="#2b2549"/><path d="M30 60l4-30 20 16c8-3 18-3 26 0l18-16 4 32c6 28-10 44-36 44s-42-18-36-46z" fill="#372f5c"/>
  <path d="M37 40l2 14 9-8zM95 40l-2 14-9-8z" fill="#c78aa4"/>
  <g class="cat-shut"><path d="M44 72q7 6 14 0M74 72q7 6 14 0" stroke="#fbeedd" stroke-width="3" fill="none" stroke-linecap="round"/></g>
  <g class="cat-open"><ellipse cx="51" cy="71" rx="8" ry="9" fill="#ffd9a0"/><ellipse cx="81" cy="71" rx="8" ry="9" fill="#ffd9a0"/><ellipse cx="51" cy="71" rx="3.5" ry="7.5" fill="#141432"/><ellipse cx="81" cy="71" rx="3.5" ry="7.5" fill="#141432"/></g>
  <path d="M62 82h8l-4 5z" fill="#e79fb2"/><path d="M66 87q-5 7-11 3M66 87q5 7 11 3" stroke="#fbeedd" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`);
export const jar = () => art(`<svg viewBox="0 0 130 170" aria-hidden="true"><path d="M24 48c-14 12-16 30-16 50v40c0 18 10 26 26 26h62c16 0 26-8 26-26V98c0-20-2-38-16-50z" fill="#cbb8f0" fill-opacity=".2" stroke="#e9defd" stroke-opacity=".7" stroke-width="3"/>
  <g class="jar-lights" fill="#ffe2ad"><circle cx="44" cy="120" r="5"/><circle cx="82" cy="98" r="6"/><circle cx="64" cy="138" r="4"/><circle cx="92" cy="134" r="5"/><circle cx="38" cy="88" r="4"/></g>
  <path d="M22 80c-4 18-4 30-3 46" stroke="#fff" stroke-opacity=".7" stroke-width="4" stroke-linecap="round" fill="none"/><path class="jar-lid" d="M22 26h86v22H22z" fill="#c98f8a"/></svg>`);
export const star = () => art(`<svg viewBox="0 0 120 330" aria-hidden="true"><path d="M60 0v210" stroke="#fbeedd" stroke-opacity=".5" stroke-width="1.5"/><path class="hung" d="M60 206c5 34 14 44 50 52-36 8-45 18-50 54-5-36-14-46-50-54 36-8 45-18 50-52z" fill="#fff1d6"/></svg>`);
export const house = () => art(`<svg viewBox="0 0 170 180" aria-hidden="true"><path d="M52 92h66c8 30 10 56 4 82H48c-6-26-4-52 4-82z" fill="#f6e3d6"/><path d="M8 96C10 40 50 10 85 10s75 30 77 86c-30 14-124 14-154 0z" fill="#c26f8c"/>
  <g fill="#fbeedd"><ellipse cx="54" cy="58" rx="13" ry="10"/><ellipse cx="102" cy="40" rx="12" ry="9"/><ellipse cx="126" cy="76" rx="10" ry="8"/><ellipse cx="84" cy="80" rx="9" ry="6"/></g>
  <path d="M72 174v-32a13 13 0 0 1 26 0v32z" fill="#6a5a94"/><circle cx="93" cy="156" r="2" fill="#ffd9a0"/><g class="house-lit"><circle cx="62" cy="122" r="7"/><circle cx="108" cy="122" r="7"/></g></svg>`);
export const lily = () => art(`<svg viewBox="0 0 180 230" aria-hidden="true"><path d="M92 226c-4-40 6-60-4-100" stroke="#6d8f86" stroke-width="7" fill="none"/><path d="M90 196c24-2 42-14 48-34-26 0-44 12-48 34z" fill="#6d8f86"/>
  <g class="horn"><path d="M82 134c-8-40-42-50-66-92 34-30 110-34 148 0-22 40-58 54-64 92z" fill="#a98bd9"/><ellipse cx="90" cy="42" rx="74" ry="24" fill="#d9c6f6"/><ellipse cx="90" cy="45" rx="50" ry="14" fill="#7a5fb0"/><path d="M90 46c-2-10 2-18 8-24" stroke="#ffd9a0" stroke-width="5" stroke-linecap="round" fill="none"/></g></svg>`);
export const crane = () => art(`<svg viewBox="0 0 200 150" aria-hidden="true"><path d="M96 84L20 26l56 78z" fill="#e8c3d0"/><path class="wing" d="M96 88L132 4l14 80z" fill="#fff7ec"/><path d="M76 104l20-20 50 0-24 34z" fill="#fbe3e0"/><path d="M146 84l46-34-40 50-30 18z" fill="#f3cfd8"/><path d="M96 88L60 14l50 60z" fill="#dcc6ee"/></svg>`);

// ---- Exhibit A: an original little sunset scene, painted at full size then pixelated.
export function mugshot() {
  const c = document.createElement('canvas');
  c.width = 480; c.height = 360;
  const g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, 260);
  sky.addColorStop(0, '#3b2d78'); sky.addColorStop(0.5, '#c0608f'); sky.addColorStop(1, '#ffb98a');
  g.fillStyle = sky; g.fillRect(0, 0, 480, 360);
  g.fillStyle = '#ffe3b0'; g.beginPath(); g.arc(330, 190, 66, 0, 7); g.fill();
  g.fillStyle = '#c96f8c'; for (let i = 0; i < 5; i++) g.fillRect(250, 190 + i * 14, 160, 2 + i * 1.4);
  g.fillStyle = '#352a63';
  [[0, 60, 90], [54, 44, 130], [92, 60, 70], [390, 50, 110], [436, 44, 80]].forEach(([x, w, h]) => g.fillRect(x, 262 - h, w, h));
  g.fillStyle = '#ffd9a0'; for (let i = 0; i < 34; i++) g.fillRect((i % 2 ? 6 : 394) + ((i * 17) % 82), 180 + ((i * 29) % 76), 4, 5);
  g.fillStyle = '#241d49'; g.fillRect(0, 258, 480, 102);
  g.fillStyle = '#e79fb2'; for (let i = 0; i < 6; i++) g.fillRect(20 + i * 84, 318, 44, 5);
  g.strokeStyle = '#181333'; g.lineCap = 'round';
  for (const [x, y, s] of [[70, 92, 1], [430, 66, 1.15]]) {
    g.lineWidth = 9 * s; g.beginPath(); g.moveTo(x + 10, 290); g.quadraticCurveTo(x - 8, 190, x, y); g.stroke();
    g.lineWidth = 7 * s;
    for (let k = 0; k < 7; k++) { const a = Math.PI + (k * Math.PI) / 6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * 36 * s, y + Math.sin(a) * 40 * s, x + Math.cos(a) * 62 * s, y + 18 * s + Math.sin(a) * 22 * s); g.stroke(); }
  }
  // her: jacket, ponytail, sunglasses, attitude
  g.fillStyle = '#2a1a33'; g.beginPath(); g.ellipse(262, 142, 20, 58, -0.5, 0, 7); g.fill();
  g.fillStyle = '#b87862'; g.fillRect(214, 168, 26, 34);
  g.beginPath(); g.ellipse(226, 140, 33, 40, 0, 0, 7); g.fill();
  g.fillStyle = '#2a1a33'; g.beginPath(); g.moveTo(190, 138); g.quadraticCurveTo(188, 88, 232, 92); g.quadraticCurveTo(268, 96, 260, 146); g.quadraticCurveTo(250, 114, 214, 116); g.quadraticCurveTo(198, 120, 190, 138); g.fill();
  g.fillStyle = '#141128'; g.beginPath(); g.roundRect(196, 134, 26, 15, 6); g.roundRect(228, 134, 26, 15, 6); g.fill(); g.fillRect(218, 137, 14, 3);
  g.fillStyle = '#ffb98a'; g.fillRect(200, 137, 9, 3); g.fillRect(232, 137, 9, 3);
  g.strokeStyle = '#7c3f45'; g.lineWidth = 3; g.beginPath(); g.moveTo(217, 164); g.quadraticCurveTo(228, 167, 237, 160); g.stroke();
  g.fillStyle = '#f0e4dc'; g.beginPath(); g.moveTo(200, 200); g.lineTo(254, 200); g.lineTo(250, 360); g.lineTo(202, 360); g.fill();
  g.fillStyle = '#4b8f98'; g.beginPath(); g.moveTo(212, 192); g.quadraticCurveTo(150, 202, 140, 360); g.lineTo(214, 360); g.closePath(); g.moveTo(242, 192); g.quadraticCurveTo(306, 202, 316, 360); g.lineTo(242, 360); g.closePath(); g.fill();
  return c;
}
export function hud(g) {
  g.fillStyle = '#0b0d1dcc'; g.beginPath(); g.arc(58, 298, 44, 0, 7); g.fill();
  g.strokeStyle = '#fbeedd'; g.lineWidth = 3; g.stroke();
  g.strokeStyle = '#8f86b4'; g.lineWidth = 6; g.beginPath(); g.moveTo(24, 286); g.lineTo(92, 310); g.moveTo(66, 258); g.lineTo(50, 338); g.stroke();
  g.fillStyle = '#ffd9a0'; g.beginPath(); g.moveTo(58, 286); g.lineTo(67, 308); g.lineTo(49, 308); g.fill();
  g.fillStyle = '#0b0d1dcc'; g.fillRect(168, 58, 120, 16); g.fillStyle = '#8fd3a4'; g.fillRect(171, 61, 92, 10);
  g.font = 'bold 15px "Courier Prime", monospace'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText('LUCIA  LV. 1', 228, 51);
  g.font = '26px serif'; g.textAlign = 'right'; g.fillStyle = '#ffd9a0'; g.fillText('★★★★☆', 468, 36);
}
