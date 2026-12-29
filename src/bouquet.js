import * as THREE from 'three';
import { BOTANY, LIGHT } from './glsl.js';
import { WORDS } from './words.js';
import { plants, petals, stems, florets, plantTex, petalTex, HERO, rnd } from './plants.js';

const FACE = '500 {}px "EB Garamond", Georgia, serif';
const font = (px) => FACE.replace('{}', px);

function textTexture(canvas, aniso) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = aniso;
  return t;
}
// Sixteen endless rows of words: the thread the petals are woven from.
function threadTexture(aniso) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.font = font(62);
  for (let r = 0; r < 16; r++) {
    let x = -rnd() * 200;
    const first = x, run = [];
    while (x < 1024 + first) { const w = WORDS[Math.floor(rnd() * WORDS.length)]; const l = g.measureText(w).width + 16; run.push([w, l]); x += l; }
    const k = 1024 / run.reduce((a, b) => a + b[1], 0); // stretch the row so it tiles without a seam
    g.save(); g.scale(k, 1);
    for (const shift of [0, 1024 / k]) { let q = first + shift; for (const [w, l] of run) { g.fillText(w, q, r * 64 + 33); q += l; } }
    g.restore();
  }
  return textTexture(c, aniso);
}
function atlasTexture(aniso) {
  const n = WORDS.length, c = document.createElement('canvas'); c.width = 1024; c.height = 2048;
  const g = c.getContext('2d'), h = 2048 / n, px = Math.floor(Math.min(h * 0.72, 100));
  g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.font = font(px);
  const wide = WORDS.map((w, i) => { const k = Math.min(1, 1000 / g.measureText(w).width); g.save(); g.translate(10, (i + 0.5) * h); g.scale(k, 1); g.fillText(w, 0, 0); g.restore(); return Math.min(1, (g.measureText(w).width * k + 20) / 1024); });
  const t = textTexture(c, aniso); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return { t, wide, ratio: 1024 / h };
}

export function createBouquet({ renderer, words: wordCount, light }) {
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const U = {
    uT: { value: 0 }, uGather: { value: 0 }, uWind: { value: 1 }, tPlant: { value: plantTex }, tPetal: { value: petalTex }, tThread: { value: threadTexture(aniso) },
    tShadow: { value: null }, uShadow: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() }, uMirror: { value: 0 }, uShade: { value: 1 },
    uRight: { value: new THREE.Vector3(1, 0, 0) }, uUp: { value: new THREE.Vector3(0, 1, 0) },
  };
  const group = new THREE.Group(), casters = [];
  const instanced = (base, n, attrs) => {
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index; for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
    g.instanceCount = n;
    for (const [k, [size, data]] of Object.entries(attrs)) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(data), size));
    return g;
  };
  function add(geo, vertexShader, fragmentShader, { cast = true, ...opts } = {}) {
    const mat = new THREE.ShaderMaterial({ uniforms: { ...U, ...opts.uniforms }, vertexShader: BOTANY + vertexShader, fragmentShader: 'precision highp float;\n' + LIGHT + fragmentShader, side: THREE.DoubleSide, ...opts.mat });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false; group.add(mesh);
    if (cast) casters.push({ mesh, mat, depth: new THREE.ShaderMaterial({ uniforms: U, vertexShader: BOTANY + vertexShader, fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }', side: THREE.DoubleSide }) });
    return mesh;
  }

  // ---- petals and leaves: every one its own curved surface
  // (hair-fine stamens get a much simpler mesh, and phones a slightly lighter one)
  const fine = (p) => p.wid * p.len < 0.0075, ids = petals.map((_, i) => i);
  for (const [across, along, set] of [[...(light ? [6, 10] : [8, 13]), ids.filter((i) => !fine(petals[i]))], [2, 5, ids.filter((i) => fine(petals[i]))]])
  add(instanced(new THREE.PlaneGeometry(2, 1, across, along).translate(0, 0.5, 0), set.length, { aId: [1, set] }), /* glsl */ `
    attribute float aId;
    varying vec3 vP, vN, vC0, vC1; varying vec2 vUv; varying vec4 vK; varying vec3 vT;
    void main() {
      Petal p = getPetal(aId); Plant q = getPlant(p.a.x);
      float open = unfold(q, p), w = woven(q, p);
      float u = position.x, v = 1. - pow(1. - position.y, 1.6);
      vec3 P = petalWorld(q, p, open, u, v);
      float e = .02, v0 = clamp(v, .02, .97);
      vec3 du = petalWorld(q, p, open, u + e, v0) - petalWorld(q, p, open, u - e, v0);
      vec3 dv = petalWorld(q, p, open, u, v0 + e) - petalWorld(q, p, open, u, v0 - e);
      vN = normalize(cross(du, dv) + 1e-7);
      if (w <= 0. || (p.s.w < .01 && open <= .001)) P = q.p;
      vP = P; vUv = vec2(u, v); vC0 = p.c0.rgb; vC1 = p.c1.rgb;
      float rows = max(4., floor(p.b.y * 2. / .027));
      vT = vec3(v * p.b.x / .43 + p.a.w * 7., u * .5 * rows / 16. + floor(p.a.w * 16.) / 16., rows);
      // folded-in petals sit in each other's shade
      float inner = p.c1.w > .5 ? 1. : mix(.5, 1., smoothstep(0., .5, p.a.z + open * .25));
      vK = vec4(w, p.c1.w, p.c0.w, inner);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.);
    }`, /* glsl */ `
    uniform sampler2D tThread;
    varying vec3 vP, vN, vC0, vC1, vT; varying vec2 vUv; varying vec4 vK;
    float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    void main() {
      float leaf = step(.5, vK.y), au = abs(vUv.x);
      float ink = texture2D(tThread, vT.xy).r;
      // Threads arrive one by one, then the gaps between them close.
      vec2 cell = vec2(floor(vT.x * 5.), floor(vT.y * 16.));
      float come = vK.x * 1.45 - h2(cell + vT.z) * .8 - vUv.y * .25;
      if (come < 0.) discard;
      float close = smoothstep(.35, 1.1, vK.x) * vK.z;
      float rim = max(smoothstep(.8, 1., au), smoothstep(.86, 1., vUv.y));
      if (ink + close * (1.05 - rim * .62) < .42) discard;
      vec3 base = mix(vC0, vC1, smoothstep(.05, .72, vUv.y));
      base = mix(base, vC0 * .8, leaf * smoothstep(.07, .0, au) * .5);
      base = mix(base * (.40 + .52 * base), base * 1.12, smoothstep(.1, .75, ink));                                      // the words stand proud of the petal
      base = mix(base, min(vec3(1.), base * 1.25 + .06), rim * .5 * (1. - leaf)); // pale edges
      base *= 1. - .075 * (1. - leaf) * (.5 + .5 * sin(vUv.x * 34. + sin(vUv.y * 5.) * 1.5)) * (1. - rim); // fine veins
      base = mix(vec3(.9), base, smoothstep(0., .22, come));        // white as it lands, then colour
      float ao = mix(.38, 1., smoothstep(0., .5, vUv.y)) * vK.w;
      gl_FragColor = vec4(lit(vP, normalize(vN), base, ao, mix(.9, .45, leaf)), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`, { uniforms: { tThread: U.tThread } });

  // ---- stems and twigs
  const tube = new THREE.CylinderGeometry(1, 1, 1, 7, 22, true); tube.translate(0, 0.5, 0);
  add(instanced(tube, stems.length, {
    aS: [4, stems.flatMap((s) => [s.f, s.main, s.rad, s.d0])], aA: [3, stems.flatMap((s) => s.a)], aB: [3, stems.flatMap((s) => s.b)], aBend: [3, stems.flatMap((s) => s.bend)], aCol: [3, stems.flatMap((s) => s.c)],
  }), /* glsl */ `
    attribute vec4 aS; attribute vec3 aA, aB, aBend, aCol;
    varying vec3 vP, vN, vC; varying vec2 vUv; varying float vW;
    vec3 along(Plant q, float t) {
      if (aS.y < .5) return q.p + q.m * ((mix(aA, aB, t) + aBend * 4. * t * (1. - t)) * q.scale);
      float g = smoothstep(0., 1., uGather), loose = mix(3.4, 1., g);
      vec3 tie = aA * vec3(loose, 1., loose), foot = aB * vec3(loose, 1., loose), top = q.p - q.dir * q.base * q.scale;
      float cut = .64;
      if (t < cut) { float s = t / cut; vec3 c = top - q.dir * distance(top, tie) * .5; return mix(mix(top, c, s), mix(c, tie, s), s); }
      float s = (t - cut) / (1. - cut);
      return mix(tie, foot, s);
    }
    void main() {
      Plant q = getPlant(aS.x);
      float w = aS.y > .5 ? (uT - q.t0 - q.knit * .3) / (q.knit * .85) : (uT - q.t0) / q.knit - aS.w * .6;
      float grown = clamp(w * (aS.y > .5 ? 1. : 1.6), 0., 1.), t = position.y * grown;
      vec3 c = along(q, t), d = normalize(along(q, t + .012) - along(q, t - .012) + 1e-6);
      vec3 x = normalize(cross(d, vec3(.13, .02, 1.))), y = cross(d, x);
      vec3 n = x * position.x + y * position.z;
      float rad = aS.z * (grown < 1. ? smoothstep(0., .08, grown - t + .01) : 1.) * (aS.y > .5 ? 1. : mix(1.1, .55, position.y));
      vP = c + n * rad * step(.001, w); vN = n; vC = aCol; vW = clamp(w, 0., 1.);
      vUv = vec2(atan(position.z, position.x) / 6.2832, t * (aS.y > .5 ? 3.4 : .8));
      gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.);
    }`, /* glsl */ `
    uniform sampler2D tThread;
    varying vec3 vP, vN, vC; varying vec2 vUv; varying float vW;
    void main() {
      if (vW <= 0.) discard;
      float ink = texture2D(tThread, vec2(vUv.y / .43, vUv.x * .5 + .1)).r;
      if (ink + smoothstep(.5, 1., vW) < .35) discard;
      gl_FragColor = vec4(lit(vP, normalize(vN), vC * (.7 + ink * .6), .95, .1), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`, { uniforms: { tThread: U.tThread } });

  // ---- baby's breath: little double blossoms of folded petals
  const pos = [], tip = [];
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + ring * 0.52, el = ring ? 1.0 : 0.35, w = 0.42;
    const dir = (t, up) => [Math.cos(t) * Math.cos(up), Math.sin(up), Math.sin(t) * Math.cos(up)];
    const L = dir(a - w, el + 0.28), M = dir(a, el), Rr = dir(a + w, el + 0.28), T = dir(a, el + 0.12).map((v) => v * 1.12);
    for (const tri of [[[0, 0, 0], L, M], [[0, 0, 0], M, Rr], [L, T, M], [M, T, Rr]]) for (const p of tri) { pos.push(...p); tip.push(Math.hypot(...p)); }
  }
  const bloom = new THREE.BufferGeometry();
  bloom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bloom.setAttribute('tip', new THREE.Float32BufferAttribute(tip, 1)); bloom.computeVertexNormals();
  add(instanced(bloom, florets.length, { aF: [4, florets.flatMap((f) => [f.f, f.size, f.d, f.spin])], aAt: [3, florets.flatMap((f) => f.p)] }), /* glsl */ `
    attribute vec4 aF; attribute vec3 aAt; attribute float tip;
    varying vec3 vP, vN; varying float vTip;
    void main() {
      Plant q = getPlant(aF.x);
      float x = clamp((uT - q.b0 - aF.z * q.bloom) / (q.bloom * .6), 0., 1.), o = x*x*(3. - 2.*x);
      float c = cos(aF.w), s = sin(aF.w); mat3 r = mat3(c, 0., -s, 0., 1., 0., s, 0., c);
      vec3 l = position; l.xz *= mix(.25, 1., o); // petals fold outward from a closed bead
      vP = q.p + q.m * ((aAt + r * l * aF.y * mix(.3, 1., o) * step(.001, x)) * q.scale);
      vN = q.m * r * normalize(mix(normalize(position + 1e-4), normal, .45)); vTip = tip;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.);
    }`, /* glsl */ `
    varying vec3 vP, vN; varying float vTip;
    void main() {
      vec3 base = mix(vec3(.62, .60, .40), vec3(.93, .90, .84), smoothstep(.1, .7, vTip));
      gl_FragColor = vec4(lit(vP, normalize(vN), base, 1., .6), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`);

  // ---- the words themselves, flying in to become petals
  const atlas = atlasTexture(aniso), W = { t: [], s: [], w: [] };
  const own = plants.map(() => []);
  petals.forEach((p, i) => fine(p) || own[p.f].push(i));
  const share = (p) => (p.id === HERO ? 0.3 : { peony: 1, ranunculus: 0.75, tulip: 0.7, lisianthus: 0.6, eucalyptus: 0.35, gyp: 0 }[p.kind]);
  const total = plants.reduce((a, p) => a + (p.id === HERO ? 0 : share(p)), 0);
  for (const p of plants) {
    const hero = p.id === HERO, n = Math.round(hero ? wordCount * 0.36 : (wordCount * 0.64 * share(p)) / total);
    for (let i = 0; i < n; i++) {
      const list = own[p.id], id = list[Math.floor((hero ? rnd() ** 0.8 : rnd() ** 0.6) * list.length)], k = Math.floor(rnd() * WORDS.length);
      W.t.push(id, (rnd() * 2 - 1) * 0.94, 0.08 + 0.92 * rnd() ** 0.7, hero ? 0.031 : 0.027);
      const a = rnd() * 6.2832, r = (hero ? 0.7 + 2.9 * rnd() ** 1.6 : 0.5 + 1.5 * rnd());
      W.s.push(Math.cos(a) * r, (rnd() - 0.42) * r * 0.62, Math.sin(a) * r, rnd());
      W.w.push(k, atlas.wide[k]);
    }
  }
  const quad = new THREE.PlaneGeometry(1, 1);
  const wordsMesh = add(instanced(quad, W.t.length / 4, { aTo: [4, W.t], aFrom: [4, W.s], aWord: [2, W.w] }), /* glsl */ `
    attribute vec4 aTo, aFrom; attribute vec2 aWord;
    uniform vec3 uRight, uUp; uniform float uRatio;
    varying vec2 vUv; varying vec4 vC; varying vec3 vP;
    void main() {
      Petal p = getPetal(aTo.x); Plant q = getPlant(p.a.x);
      float late = p.c1.w > .5 ? .4 : 0., fly = q.knit > 5. ? 2.3 : 1.6;
      float land = q.t0 + q.knit * (late + aFrom.w * (1. - late) * .97), x = (uT - land + fly) / fly;
      float near = clamp(x, 0., 1.), e = near * near * (3. - 2. * near) * .55 + .45 * (1. - pow(1. - near, 2.)), seat = smoothstep(.7, 1., near);
      float open = unfold(q, p);
      vec3 T = petalWorld(q, p, open, aTo.y, aTo.z);
      vec3 dv = normalize(petalWorld(q, p, open, aTo.y, min(aTo.z + .03, 1.)) - petalWorld(q, p, open, aTo.y, aTo.z - .03) + 1e-6);
      vec3 du = normalize(petalWorld(q, p, open, aTo.y + .03, min(aTo.z, .96)) - petalWorld(q, p, open, aTo.y - .03, min(aTo.z, .96)) + 1e-6);
      vec3 P = T + aFrom.xyz * (1. - e) + vec3(0., sin(uT * 1.3 + aFrom.w * 30.) * .03 * (1. - e), 0.);
      vec3 right = normalize(mix(uRight, dv * sign(dot(dv, uRight) + .3), seat) + 1e-5), up = normalize(mix(uUp, du * sign(dot(du, uUp) + .01), seat) + 1e-5);
      float h = aTo.w * mix(1.75, 1., seat) * mix(1., q.scale, seat);
      bool live = x > 0. && !(p.s.w < .01 && open < .02 && near >= 1.);
      P += (right * position.x * h * uRatio * aWord.y + up * position.y * h) * (live ? 1. : 0.);
      P += normalize(uEye0 - P) * .012 * seat;
      vUv = vec2((position.x + .5) * aWord.y, 1. - (aWord.x + .5 - position.y * .98) / float(ROWS));
      vec3 tinted = mix(p.c0.rgb, p.c1.rgb, aTo.z) * 1.25 + .05;
      vC = vec4(mix(vec3(.95), tinted, smoothstep(.72, .93, e)), smoothstep(0., .12, x) * mix(1., mix(.45, 1., aFrom.w), step(.9, e) * (1. - seat)) * mix(.95, .55, smoothstep(q.t0 + q.knit, q.t0 + q.knit + 3., uT)));
      vP = P;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.);
    }`.replace('uniform vec3 uRight', 'uniform vec3 uEye0, uRight').replaceAll('ROWS', WORDS.length), /* glsl */ `
    uniform sampler2D tAtlas; varying vec2 vUv; varying vec4 vC; varying vec3 vP;
    void main() {
      float a = texture2D(tAtlas, vUv).a * vC.a;
      if (a < .03) discard;
      gl_FragColor = vec4(vC.rgb * (uMirror > .5 ? .6 : 1.), a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`, { cast: false, uniforms: { tAtlas: { value: atlas.t }, uRatio: { value: atlas.ratio }, uEye0: U.uEye }, mat: { transparent: true, depthWrite: false } });
  wordsMesh.renderOrder = 3;

  // ---- one soft shadow map, lit from the upper left
  const size = 1024, rt = new THREE.WebGLRenderTarget(size, size, { depthTexture: new THREE.DepthTexture(size, size, THREE.UnsignedIntType) });
  U.tShadow.value = rt.depthTexture;
  const sun = new THREE.OrthographicCamera(-3, 3, 3, -3, 0.5, 14);
  sun.position.set(-0.42, 0.5, 0.757).multiplyScalar(7).add(new THREE.Vector3(0, 2.4, 0)); sun.lookAt(0, 2.4, 0); sun.updateMatrixWorld();
  U.uShadow.value.multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse);
  const stage = new THREE.Scene();
  function shadows() {
    const home = group.parent;
    for (const c of casters) c.mesh.material = c.depth;
    wordsMesh.visible = false;
    stage.add(group);
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(stage, sun); renderer.setRenderTarget(null);
    home.add(group);
    wordsMesh.visible = true;
    for (const c of casters) c.mesh.material = c.mat;
  }
  return { group, U, shadows };
}
