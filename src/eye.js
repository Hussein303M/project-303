// The eye: a landscape of flowers that turns out to be looking back.
// Local axes: x right, y toward the brow, z out toward whoever is looking.
import * as THREE from 'three';

let s = 30303;
const rnd = () => ((s = (s * 48271) % 2147483647) - 1) / 2147483646;
const R = (a, b) => a + rnd() * (b - a), GOLDEN = 2.39996;
const W = 2.9; // half the eye's width
const mid = (x) => 0.055 * x - 0.05, arch = (x, p) => Math.max(0, 1 - (x / W) ** 2) ** p;
const upper = (x) => mid(x) + 1.24 * arch(x, 0.85), lower = (x) => mid(x) - 0.98 * arch(x, 0.9);

const COMMON = /* glsl */ `
precision highp float;
uniform float uT, uDawn, uOpen, uIris, uPupil, uFog, uDim, uGlow, uPulse, uWord;
uniform vec2 uGaze; uniform vec3 uCam;
float arch(float x, float p) { return pow(max(0., 1. - x*x / ${(W * W).toFixed(3)}), p); }
float midY(float x) { return .055 * x - .05; }
float shutY(float x) { return midY(x) - .44 * arch(x, .9); }
float upperY(float x) { return mix(shutY(x), midY(x) + 1.24 * arch(x, .85), uOpen); }
float lowerY(float x) { return mix(shutY(x), midY(x) - .98 * arch(x, .9), uOpen); }
float grown(float r) { return smoothstep(0., 1.3, uDawn - r * .8); }
// distance swallows light, and the ground darkens where the words will be
float veil(vec3 p) { return exp(-max(0., distance(p, uCam) - uFog) * .085) * (1. - uDim * (.9 * exp(-pow((p.y - uWord) / .75, 2.) - p.x * p.x / 3.5) + .75 * smoothstep(3.2, 7.5, length(p.xy * vec2(.8, 1.))))); }
bool behindLid(vec2 p) { float m = .5 * smoothstep(.7, 1., uOpen); return p.y > upperY(p.x) + m || p.y < lowerY(p.x) - m; }
`;
// A fine thread: lashes, brow, and the filaments of the iris. Also places the little gold tip.
const THREAD = /* glsl */ `
attribute vec4 aRoot, aGo; attribute vec4 aLook; // x, y, kind, seed | direction, length | bend, brightness
varying vec3 vP; varying vec4 vC; varying float vKind;
vec3 thread(float t) {
  float k = aRoot.z, x = aRoot.x, shut = 1. - uOpen; vec3 o, d = aGo.xyz, b = aLook.xyz;
  if (k < .5) { o = vec3(x, upperY(x), .16 + .4 * shut); d = mix(d, vec3(d.x, -.55, .75), shut); b = mix(b, vec3(b.x, -.35, -.2), shut); }
  else if (k < 1.5) o = vec3(x, lowerY(x), .12);
  else if (k < 2.5) { float c = cos(x), s = sin(x), open = smoothstep(.15, 1., uIris); vec2 n = vec2(c, s); o = vec3(n * (aRoot.y + uPupil) + uGaze, .06); d = vec3(n * d.x * open, d.z); b = vec3(n * b.x * open, b.z); }
  else o = vec3(x, aRoot.y + .12 * shut * -1., .1);
  float g = k > 1.5 && k < 2.5 ? smoothstep(0., .7, uIris) : grown(length(o.xy)), len = aGo.w * g;
  vec3 sway = vec3(sin(uT * 1.1 + aRoot.w * 9. + x), 0., cos(uT * .9 + aRoot.w * 7.)) * .035 * t * t;
  return o + (d * t + b * t * t + sway) * len;
}`;

export function createEye({ light, px }) {
  const root = new THREE.Group();
  const U = { uT: { value: 0 }, uDawn: { value: 0 }, uOpen: { value: 1 }, uIris: { value: 0 }, uPupil: { value: 0 }, uFog: { value: 12 }, uDim: { value: 0 }, uGlow: { value: 0 }, uPulse: { value: 0 }, uWord: { value: -2.4 }, uGaze: { value: new THREE.Vector2() }, uCam: { value: new THREE.Vector3() }, uPx: { value: px } };
  const mesh = (geo, vertexShader, fragmentShader, extra = {}) => {
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: U, vertexShader: COMMON + vertexShader, fragmentShader: COMMON + fragmentShader, side: THREE.DoubleSide, ...extra }));
    m.frustumCulled = false; root.add(m); return m;
  };
  const many = (base, attrs) => {
    const g = new THREE.InstancedBufferGeometry(); g.index = base.index; for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
    for (const [k, rows] of Object.entries(attrs)) { g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(rows.flat()), rows[0].length)); g.instanceCount = rows.length; }
    return g;
  };
  const END = '\n#include <colorspace_fragment>\n';

  // ---- the ground: dark earth, gently risen round the eye
  mesh(new THREE.PlaneGeometry(60, 60, 1, 1), 'varying vec3 vP; void main(){ vP=position-vec3(0.,0.,.03); gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.); }', `varying vec3 vP;
    void main(){ float r=length(vP.xy); float in_=step(lowerY(vP.x),vP.y)*step(vP.y,upperY(vP.x))*step(abs(vP.x),${W.toFixed(2)})*grown(r);
      vec3 c=mix(mix(vec3(.006,.002,.008),vec3(.020,.0015,.003),smoothstep(0.,2.,uDawn-r)),vec3(.006,.008,.022),in_)+vec3(.026,.010,.002)*exp(-r*1.3)*uGlow*(1.-uDim*.7);
      gl_FragColor=vec4(c*veil(vP),smoothstep(28.,16.,r)*min(1.,veil(vP)*1.5)); ${END} }`, { transparent: true, depthWrite: false }).renderOrder = -2;

  // ---- thousands of small feathery flowers: the skin, the lids, the white of the eye
  const petals = light ? 18 : 26, segs = light ? 3 : 4, hp = [], ht = [], hi = [];
  for (let i = 0; i < petals; i++) {
    const L = (i + 0.5) / petals, a = i * GOLDEN, th0 = 0.1 + 1.3 * Math.sqrt(L), bend = R(-1.1, 1.5), side = R(-0.8, 0.8), len = R(0.7, 1.15), wid = R(0.024, 0.042) * (light ? 1.3 : 1);
    let r = 0.06, z = 0; const at = hp.length / 3, c = Math.cos(a), sn = Math.sin(a);
    for (let j = 0; j <= segs; j++) {
      const t = j / segs, th = th0 + bend * t; if (j) { r += (Math.sin(th) * len) / segs; z += (Math.cos(th) * len) / segs; }
      const w = wid * Math.sqrt(t + 0.12) * (1.25 - t) * 1.5;
      for (const u of [-1, 1]) { const q = u * w + side * t * t * 0.6; hp.push(c * r - sn * q, sn * r + c * q, z); ht.push(t); }
      if (j < segs) { const k = at + j * 2; hi.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
  }
  const head = new THREE.BufferGeometry(); head.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); head.setAttribute('tip', new THREE.Float32BufferAttribute(ht, 1)); head.setIndex(hi);
  const at = [], look = [], put = (x, y, size, c, region, lid = 0) => { at.push([x, y, size, R(0, 6.28)]); look.push([...c, region + lid * 0.9]); };
  const col = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), dim = (c, k) => c.map((v) => v * k);
  const RED = col('#c80d14'), DEEP = col('#70060d'), HOT = col('#f03028'), ROSE = col('#8c1030'), PALE = col('#a9b4dc'), ICE = col('#7c8ac4');
  // Dart throwing on a coarse grid, wider apart the farther out.
  const cells = new Map(), key = (i, j) => i * 4096 + j, near = (x, y, d) => { const i = Math.floor(x), j = Math.floor(y); for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const o of cells.get(key(a, b)) ?? []) if ((o[0] - x) ** 2 + (o[1] - y) ** 2 < d * d) return true; return false; };
  const keep = (x, y) => { const k = key(Math.floor(x), Math.floor(y)); cells.has(k) ? cells.get(k).push([x, y]) : cells.set(k, [[x, y]]); };
  for (let i = 0, n = 0; i < 60000 && n < (light ? 2900 : 5000); i++) {
    const r = 19 * rnd() ** 0.95, a = rnd() * 6.2832, x = Math.cos(a) * r, y = Math.sin(a) * r, d = 0.15 + 0.034 * Math.max(0, r - 3.2) + (light ? 0.03 : 0);
    const inX = Math.abs(x) < W, up = inX ? y - upper(x) : 9, down = inX ? lower(x) - y : 9, corner = inX ? 9 : Math.hypot(Math.abs(x) - W, y - mid(x));
    if ((up < 0.3 && down < 0.06) || corner < 0.12 || near(x, y, d)) continue;
    const crease = Math.exp(-(((up - 0.85) / 0.34) ** 2)), under = Math.exp(-(((down - 0.33) / 0.24) ** 2)); // shadow behind the lashes
    if (rnd() < crease * 0.75 || rnd() < under * 0.7) continue;
    keep(x, y); n++;
    const patch = 0.5 + 0.5 * Math.sin(x * 1.1 + Math.sin(y * 0.9) * 2) * Math.cos(y * 1.3 + x * 0.4), c = blend(blend(DEEP, RED, 0.25 + 0.75 * patch * R(0.5, 1.2)), rnd() < 0.12 ? HOT : ROSE, R(0, 0.35));
    put(x, y, d * R(1.1, 1.6) * (light ? 1.12 : 1), dim(c, (1 - 0.8 * crease) * (1 - 0.7 * under) * (rnd() < 0.28 ? R(1.7, 2.8) : R(0.45, 1.1))), 0);
  }
  for (let i = 0; i < (light ? 210 : 330); i++) { const x = R(-1, 1) * W * 0.985, v = rnd() ** 1.2, lump = 0.5 + 0.5 * Math.sin(x * 7 + Math.sin(x * 3) * 2 + v * 3); put(x, 0, R(0.15, 0.25), dim(blend(RED, HOT, R(0, 0.7)), 0.25 + 1.1 * lump * R(0.5, 1)), 2, v); } // the upper lid, thick with blossom
  for (let i = 0, n = 0; i < 9000 && n < (light ? 420 : 620); i++) {
    const x = R(-1, 1) * W, y = R(lower(x), upper(x)); if (Math.hypot(x, y) < 0.92 || y > upper(x) - 0.06 || y < lower(x) + 0.05 || near(x, y, 0.1)) continue;
    keep(x, y); n++; const inner = Math.max(0, (-x - 2.15) / 0.7); put(x, y, R(0.115, 0.17), dim(blend(blend(PALE, ICE, rnd()), ROSE, Math.min(0.8, inner)), R(0.7, 1.8) * (1 - 0.35 * (Math.abs(x) / W) ** 3)), 1);
  }
  mesh(many(head, { aAt: at, aLook: look }), /* glsl */ `
    attribute vec4 aAt, aLook; attribute float tip; varying vec3 vP, vC; varying float vTip, vIn;
    void main() {
      float region = floor(aLook.w), lid = fract(aLook.w) / .9; vec2 p = aAt.xy; float z = 0., g = 1., r = length(p);
      if (region > 1.5) { float top = midY(p.x) + 1.24 * arch(p.x, .85) + .46; p.y = mix(upperY(p.x) + .02, top, lid); z = .10 + .62 * (1. - uOpen) * (1. - lid * .7); r = length(p); }
      else if (region > .5) z = .10 * (1. - r * r / 9.);
      float lit = smoothstep(0., 2.2, uDawn - r);
      g = region > .5 ? grown(r) : mix(.8, 1., lit);
      float c = cos(aAt.w), s = sin(aAt.w); vec3 l = position; l.xy = mat2(c, s, -s, c) * l.xy;
      l.xy += l.z * (vec2(sin(aAt.w * 7.), cos(aAt.w * 5.)) * .22 + .06 * vec2(sin(uT * .8 + p.x * 1.5), cos(uT * .7 + p.y * 1.5)));
      vP = vec3(p, z) + l * aAt.z * g; vTip = tip; vIn = step(.5, region) * step(region, 1.5);
      // violet dusk before the light comes, a brighter edge as it passes, then full colour
      float glint = exp(-abs(uDawn - r - .5) * 1.3) * step(.01, uDawn);
      vec3 night = vec3(.055, .012, .060) * (.5 + aLook.r * 1.2);
      vC = mix(night, aLook.rgb, lit) + vec3(.20, .05, .34) * glint * .55 + vec3(.17, .062, .012) * exp(-r * .95) * uGlow * (vIn > .5 ? .5 : 1. - lit * .75);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.);
    }`, /* glsl */ `
    varying vec3 vP, vC; varying float vTip, vIn;
    void main() {
      if (vIn > .5 && behindLid(vP.xy)) discard;
      float under = vIn > .5 ? smoothstep(-.02, .42, upperY(vP.x) - vP.y) * .65 + .35 : 1.; // the lid's shadow on the white
      gl_FragColor = vec4(vC * mix(.05, 1.4, smoothstep(.05, .9, vTip)) * under * veil(vP), 1.); ${END}
    }`);

  // ---- the iris: ragged petals edged with light, opening from a bud
  const ip = [], il = [];
  for (const [n, r0, len, wid, tone, lift] of [[38, 0.40, 0.33, 0.07, 1, 0.46], [27, 0.54, 0.54, 0.1, 0.2, 0.3], [24, 0.6, 0.58, 0.115, 0, 0.14]]) for (let i = 0; i < n; i++) { ip.push([(i / n) * 6.2832 + R(-0.06, 0.06) + tone, r0, len * R(0.86, 1.14), wid * R(0.85, 1.2)]); il.push([tone, lift * R(0.8, 1.2), rnd(), 0]); }
  mesh(many(new THREE.PlaneGeometry(2, 1, 4, 9).translate(0, 0.5, 0), { aAt: ip, aLook: il }), /* glsl */ `
    attribute vec4 aAt, aLook; varying vec3 vP; varying vec2 vUv; varying vec2 vL;
    void main() {
      float u = position.x, t = position.y, open = smoothstep(0., 1., uIris * 1.25 - aLook.x * .12 - aLook.z * .1);
      float c = cos(aAt.x), s = sin(aAt.x), r = aAt.y + uPupil * (1. - t * .8) + aAt.z * t * mix(.22, 1., open);
      float z = .05 + aLook.y * mix(2.2 * t, sin(t * 2.5), open) + .03 * sin(u * 3. + t * 9. + aLook.z * 20.) + .05 * u * u * t;
      float w = aAt.w * mix(.5, 1., t) * mix(.6, 1., open);
      vP = vec3(vec2(c, s) * r + vec2(-s, c) * u * w + uGaze, z * mix(.35, 1., smoothstep(.0, .5, uOpen))); vUv = vec2(u, t); vL = aLook.xz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.);
    }`, /* glsl */ `
    varying vec3 vP; varying vec2 vUv, vL;
    void main() {
      if (behindLid(vP.xy)) discard;
      float rag = .90 + .055 * sin(vUv.x * 7. + vL.y * 30.) + .045 * sin(vUv.x * 17. + vL.y * 70.); // torn, uneven tips
      if (vUv.y > rag) discard;
      float edge = max(smoothstep(.76, .98, abs(vUv.x)), smoothstep(rag - .075, rag - .01, vUv.y)), rib = exp(-vUv.x * vUv.x * 90.) * .35 + .10 * pow(.5 + .5 * sin(vUv.x * 21. + vL.y * 9.), 3.);
      vec3 body = mix(mix(vec3(.007, .002, .0015), vec3(.034, .0085, .004), vUv.y), mix(vec3(.045, .011, .004), vec3(.21, .055, .012), vUv.y), smoothstep(.2, 1., vL.x));
      vec3 c = body * (.7 + .3 * uPulse) * mix(1., .5, uDim) + mix(vec3(.50, .13, .028), vec3(1., .42, .10), clamp(vL.x + .2, 0., 1.)) * mix(vec3(1.15, 1.05, 1.), vec3(.17, .115, .10), uDim) * (edge * .8 + rib) * mix(.42, 1., vL.x);
      float shade = smoothstep(-.02, .4, upperY(vP.x) - vP.y) * .5 + .5;
      gl_FragColor = vec4(c * uGlow * shade * mix(.35, 1., smoothstep(.0, .2, vUv.y)), 1.); ${END}
    }`);
  // the pupil
  mesh(new THREE.CircleGeometry(1, 48), 'varying vec3 vP; void main(){ vP=vec3(position.xy*(.44+uPupil)+uGaze,.055); gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.); }', `varying vec3 vP; void main(){ if(behindLid(vP.xy)) discard; gl_FragColor=vec4(vec3(.0012,.0012,.004)*uGlow,1.); ${END} }`);

  // ---- threads
  const root4 = [], go = [], bend = [];
  const thread = (x, y, kind, dir, len, b, bright) => { root4.push([x, y, kind, rnd()]); go.push([...dir, len]); bend.push([...b, bright]); };
  const lashes = light ? 150 : 220;
  for (let i = 0; i < lashes; i++) { const k = -0.985 + (1.97 * (i + rnd() * 0.9)) / lashes, j = R(-0.08, 0.08); thread(k * W, 0, 0, [k * 0.3 + j + 0.22 * Math.max(0, k), 0.5 + R(-0.05, 0.08), 0.7], R(0.8, 1.25) * (0.82 + 0.18 * (1 - k * k) + 0.42 * Math.max(0, k) ** 1.5), [k * 0.6 - j * 1.4 + 0.2 * Math.max(0, k), 0.55 - 0.1 * k * k, -0.42], R(0.55, 1.1)); }
  for (let i = 0; i < lashes * 0.45; i++) { const k = -0.96 + (1.92 * (i + rnd())) / (lashes * 0.45); thread(k * W, 0, 1, [k * 0.2 + R(-0.06, 0.06), -0.5, 0.5], R(0.38, 0.62), [k * 0.5 + R(-0.12, 0.12), -0.36, -0.22], R(0.4, 0.85)); }
  for (let i = 0; i < 96; i++) { const outer = i % 5 < 3 ? 1 : 0; thread((i / 96) * 6.2832 + R(-0.03, 0.03), outer ? R(0.62, 0.78) : R(0.46, 0.52), 2, [outer ? 0.30 : 0.18, 0, 0.92], outer ? R(0.5, 0.78) : R(0.42, 0.6), [outer ? 0.34 : 0.20, 0, -0.18], outer ? 0.3 : 0.9); }
  for (let i = 0; i < (light ? 420 : 700); i++) { const k = rnd() ** 1.15, x = -2.75 + 5.9 * k, v = R(-1, 1), y = 2.38 + 0.8 * Math.sin(k * 2.75) ** 1.1 + 0.27 * v * (1.08 - k ** 2) * Math.min(1, 0.55 + k * 3); thread(x, y, 3, [0.62, 0.62 - 1.15 * k - 0.22 * v, 0.3], R(0.34, 0.6), [0.2, -0.12, -0.22], R(0.3, 0.8)); }
  const V = { aRoot: root4, aGo: go, aLook: bend }, hue = `vec3 threadHue(float k, float b, float t) { return k > 1.5 && k < 2.5 ? mix(vec3(.26,.07,.016), vec3(1.,.44,.12), b) * mix(vec3(1.1, 1., 1.), vec3(.24, .17, .15), uDim) * uGlow : mix(vec3(.30,.006,.010), vec3(.95,.045,.040), t) * b; }`;
  mesh(many(new THREE.PlaneGeometry(2, 1, 1, light ? 7 : 10).translate(0, 0.5, 0), V), THREAD + hue + /* glsl */ `
    void main() {
      float t = position.y; vec3 p = thread(t), d = normalize(thread(t + .03) - thread(t - .03) + 1e-6), side = normalize(cross(d, uCam - p) + 1e-6);
      float far = distance(p, uCam), w = max(.0075 * mix(1.15, .7, t), far * .00055);
      vP = p + side * position.x * w; vKind = aRoot.z; vC = vec4(threadHue(aRoot.z, aLook.w, t), 1.);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.);
    }`, /* glsl */ `
    varying vec3 vP; varying vec4 vC; varying float vKind;
    void main() { bool iris = vKind > 1.5 && vKind < 2.5; if (iris && uOpen < .97 && behindLid(vP.xy)) discard; gl_FragColor = vec4(vC.rgb * (iris ? 1. : veil(vP)), 1.); ${END} }`);
  const tips = root4.map((q, i) => i).filter((i) => root4[i][2] < 2.5 && (root4[i][2] !== 2 || i % 2 === 0));
  mesh(many(new THREE.CircleGeometry(1, 10), { aRoot: tips.map((i) => root4[i]), aGo: tips.map((i) => go[i]), aLook: tips.map((i) => bend[i]) }), THREAD + /* glsl */ `
    void main() {
      vec3 p = thread(1.), d = normalize(p - thread(.94) + 1e-6), n = normalize(uCam - p), side = normalize(cross(d, n) + 1e-6), up = cross(n, side);
      float g = aRoot.z > 1.5 ? smoothstep(.6, 1., uIris) : smoothstep(.7, 1., grown(length(p.xy)));
      vP = p + (side * position.x * .055 + up * position.y * .0125) * g; vKind = aRoot.z; vC = vec4(mix(vec3(1., .33, .035), vec3(1., .62, .20), position.y * .5 + .5) * (.6 + .4 * aLook.w), 1.);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.);
    }`, /* glsl */ `
    varying vec3 vP; varying vec4 vC; varying float vKind;
    void main() { if (vKind > 1.5 && uOpen < .97 && behindLid(vP.xy)) discard; gl_FragColor = vec4(vC.rgb * (vKind > 1.5 ? uGlow : veil(vP)), 1.); ${END} }`);

  // ---- the red line along both lids
  mesh(new THREE.PlaneGeometry(2, 2, 160, 1), /* glsl */ `
    varying vec3 vP; varying float vV;
    void main() {
      float a = (position.x * .5 + .5) * 2., x, y, side = a < 1. ? 1. : -1.; a = a < 1. ? a : 2. - a; // out along the top, back along the bottom
      x = (a * 2. - 1.) * ${W.toFixed(2)}; x = sign(x) * ${W.toFixed(2)} * (1. - pow(1. - abs(x) / ${W.toFixed(2)}, 1.5));
      y = side > 0. ? upperY(x) : lowerY(x);
      float g = grown(length(vec2(x, y)));
      vP = vec3(x, y + position.y * .017 * mix(.6, 1., g), .17 + (1. - uOpen) * .45); vV = g;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.);
    }`, `varying vec3 vP; varying float vV; void main() { if (vV < .02) discard; gl_FragColor = vec4(vec3(.92, .018, .028) * vV * vV * veil(vP), 1.); ${END} }`);

  // ---- light: the blue breath round the iris, the glint, and sparks in the dark all along the way in
  const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  mesh(new THREE.PlaneGeometry(2, 2), /* glsl */ `
    varying vec2 v; varying float vNear; void main() { v = position.xy; vec4 m = modelViewMatrix * vec4(uGaze, .3, 1.); float k = max(2.7, -m.z * .03); m.xy += v * k; vNear = max(uDim, smoothstep(30., 12., -m.z)); gl_Position = projectionMatrix * m; }`,
    `varying vec2 v; varying float vNear; void main() { float d = length(v), f = max(0., 1. - d); float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); gl_FragColor = vec4(max(vec3(0.), vec3(.30, .10, .016) * exp(-d * d * 6.) * f * uGlow * (.8 + .5 * uPulse) * mix(.35, 1., uOpen) * mix(1., .12, uDim) * mix(1., smoothstep(.12, .34, d), vNear) + (n - .5) / 255. * f), 1.); ${END} }`, additive).renderOrder = 5;
  mesh(new THREE.PlaneGeometry(2, 2), /* glsl */ `
    varying vec2 v; void main() { v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(vec3(-.36, .42, .75) + vec3(uGaze * .5, 0.) + position * .30, 1.); }`,
    `varying vec2 v; void main() { vec2 a = v * vec2(1., 1.) + vec2(.12, -.16), b = v + vec2(-.32, .42); float g = exp(-dot(a, a) * 16.) * 1.5 + exp(-dot(b, b) * 60.) * 1.1 + exp(-dot(v, v) * 5.) * .16 * max(0., 1. - dot(v, v)); gl_FragColor = vec4(vec3(.82, .93, 1.) * g * uDim * smoothstep(.55, 1., uOpen), 1.); ${END} }`, { ...additive, depthTest: false }).renderOrder = 6;
  const sp = [], sl = [];
  for (let i = 0; i < (light ? 520 : 800); i++) { const trail = i % 5 < 3, a = R(0, 6.28), r = trail ? 1.2 + 9 * rnd() : 9 * Math.sqrt(rnd()); sp.push(Math.cos(a) * r, Math.sin(a) * r, trail ? 6 + 84 * rnd() : 0.4 + 5 * rnd() ** 1.5); sl.push(rnd(), rnd(), rnd()); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('aLook', new THREE.Float32BufferAttribute(sl, 3));
  const sparks = new THREE.Points(sg, new THREE.ShaderMaterial({ uniforms: U, ...additive, vertexShader: COMMON + /* glsl */ `
    attribute vec3 aLook; uniform float uPx; varying vec3 vC;
    void main() {
      vec3 p = position + vec3(sin(uT * .3 + aLook.x * 30.), cos(uT * .26 + aLook.y * 30.), sin(uT * .2 + aLook.z * 30.)) * .3; vec4 m = modelViewMatrix * vec4(p, 1.);
      float size = (.010 + .022 * aLook.x * aLook.x) * 3. * uPx * projectionMatrix[1][1] / max(.3, -m.z);
      vC = (aLook.y < .4 ? vec3(1., .52, .16) : aLook.y < .72 ? vec3(.22, .38, 1.) : vec3(1., .22, .32)) * (.55 + .45 * sin(uT * (1. + aLook.z * 2.) + aLook.x * 40.)) * min(1., size * size / 6.) * smoothstep(75., 30., -m.z) * smoothstep(.0, .4, uGlow);
      gl_PointSize = clamp(size, 2.5, 60.); gl_Position = projectionMatrix * m;
    }`, fragmentShader: `precision highp float; varying vec3 vC; void main() { float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; gl_FragColor = vec4(vC * (exp(-d * d * 14.) + .18 * (1. - d) * (1. - d)), 1.); ${END} }` }));
  sparks.frustumCulled = false; sparks.renderOrder = 7; root.add(sparks);
  root.visible = false;
  return { root, U };
}
