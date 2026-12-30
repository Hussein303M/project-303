import * as THREE from 'three';
import { BOTANY, LIGHT } from './glsl.js';
import { heartCore, heartVessels, HC, HS } from './heart.js';
import { plants, petals, stems, florets, plantTex, petalTex, HERO, BEATS, rnd } from './plants.js';

// Seamless noise. Red: soft clouds. Green: fine dust. Petals condense through it.
function dustTexture(aniso) {
  const n = 256, data = new Uint8Array(n * n * 4), ease = (t) => t * t * (3 - 2 * t);
  const octave = (cells) => {
    const g = Float32Array.from({ length: cells * cells }, rnd);
    return (x, y) => {
      const u = (x / n) * cells, v = (y / n) * cells, i = Math.floor(u), j = Math.floor(v), a = ease(u - i), b = ease(v - j);
      const at = (p, q) => g[(q % cells) * cells + (p % cells)];
      return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
    };
  };
  const [a, b, c] = [octave(8), octave(16), octave(32)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) data.set([255 * (a(x, y) * 0.5 + b(x, y) * 0.3 + c(x, y) * 0.2), 255 * rnd(), 0, 255], (y * n + x) * 4);
  const t = new THREE.DataTexture(data, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true;
  return t;
}

const R = (a, b) => a + rnd() * (b - a);

export function createBouquet({ renderer, motes: moteCount, light }) {
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const U = {
    uT: { value: 0 }, uGather: { value: 0 }, uWind: { value: 1 }, tPlant: { value: plantTex }, tPetal: { value: petalTex }, tDust: { value: dustTexture(aniso) },
    tShadow: { value: null }, uShadow: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() }, uMirror: { value: 0 }, uShade: { value: 1 },
    uPx: { value: 1000 }, uHeart: { value: 0 }, uStrip: { value: 0 }, uCore: { value: 0 }, uAura: { value: 0 }, uWake: { value: 0 }, uHole: { value: 0 }, uGold: { value: 0 }, uPulse: { value: new THREE.Vector3() },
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
  // (the first flower is seen close, so its mesh is finest; hair-fine stamens need very little; phones get slightly less)
  const fine = (p) => p.wid * p.len < 0.0075, ids = petals.map((_, i) => i);
  const close = (p) => p.f === HERO;
  // near: the bouquet's flowers in full detail. far: the same flowers once they are small, on the heart. extra: the heart's own.
  const near = [], far = [], extra = [];
  for (const [group, across, along, set] of [
    [near, ...(light ? [12, 16] : [18, 22]), ids.filter((i) => close(petals[i]) && !fine(petals[i]))], [near, ...(light ? [6, 10] : [8, 13]), ids.filter((i) => !petals[i].extra && !close(petals[i]) && !fine(petals[i]))], [[], 2, 5, ids.filter((i) => fine(petals[i]) && !petals[i].extra)],
    [far, 4, 7, ids.filter((i) => !petals[i].extra && !fine(petals[i]))], [extra, 1, light ? 3 : 5, ids.filter((i) => petals[i].extra)],
  ]) group.push(add(instanced(new THREE.PlaneGeometry(2, 1, across, along).translate(0, 0.5, 0), set.length, { aId: [1, set] }), /* glsl */ `
    attribute float aId;
    varying vec3 vP, vN, vC0, vC1; varying vec2 vUv; varying vec4 vK, vT, vH;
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
      // on the heart a flower takes the heart's colour, and its petals share the light of the surface they sit on
      vH = vec4(q.dir, q.tint.a);
      if (q.extra < .5) { vC0 = mix(vC0, q.tint.rgb * .35, q.tint.a); vC1 = mix(vC1, q.tint.rgb * (.4 + .4 * p.a.w), q.tint.a); }
      if (p.glow > .5) vN = normalize(mix(vN * sign(dot(vN, q.dir) + 1e-4), q.dir, .55));
      vT = vec4(u * p.b.y + p.a.w * 7., v * p.b.x + p.a.w * 13., p.a.w, p.glow); // where this petal sits in the dust
      // folded-in petals sit in each other's shade
      float inner = p.c1.w > .5 ? 1. : mix(.5, 1., smoothstep(0., .5, p.a.z + open * .25));
      vK = vec4(w, p.c1.w, smoothstep(.03, .08, p.s.y) * (1. - q.tint.a), inner); // z: how feathered its edge is
      gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.);
    }`, /* glsl */ `
    uniform sampler2D tDust;
    varying vec3 vP, vN, vC0, vC1; varying vec2 vUv; varying vec4 vK, vT, vH;
    void main() {
      float leaf = step(.5, vK.y), au = abs(vUv.x);
      // frilled petals end in torn threads of light, like the heart's blooms and the iris
      float rag = 1. - vK.z * (.035 + .035 * sin(vUv.x * 15. + vT.z * 40.) + .035 * sin(vUv.x * 37. + vT.z * 90.));
      if (vUv.y > rag) discard;
      float cloud = texture2D(tDust, vT.xy * 1.6).r, dust = texture2D(tDust, vT.xy * 1.15).g;
      // The petal condenses out of the glowing dust that settles on it, grain by grain.
      float come = vK.x * 1.55 - .3 - (cloud * .62 + dust * .28) - vUv.y * .25;
      if (come < 0.) discard;
      float rim = max(smoothstep(.8, 1., au), smoothstep(rag - .13, rag, vUv.y));
      vec3 base = mix(vC0, vC1, smoothstep(.05, .72, vUv.y));
      base = mix(base, vC0 * .8, leaf * smoothstep(.07, .0, au) * .5);
      float fibre = texture2D(tDust, vec2(vUv.x * .42 + vT.z, vUv.y * .05 + vT.z * 3.)).r; // silky grain, running root to tip
      fibre = mix(fibre, texture2D(tDust, vec2(vUv.x * 2.3 + vT.z * 5., vUv.y * .16)).r, .5);
      base = mix(base * (.40 + .52 * base), base * 1.12, clamp(.42 + (fibre - .5) * 2.4, 0., 1.));
      base = mix(base, min(vec3(1.), base * 1.9 + vec3(.05, .012, .006)), rim * rim * .8 * (1. - leaf)); // edges that catch fire
      float fine = vUv.x * 104. + sin(vUv.y * 4. + vT.z * 9.) * 2.6, seen = 1. - smoothstep(.6, 2.2, fwidth(fine));
      base *= 1. + (1. - leaf) * seen * smoothstep(.15, .8, vUv.y) * (.75 * pow(.5 + .5 * sin(fine), 3.) - .28); // drawn in fine bright threads
      base *= 1. - .075 * (1. - leaf) * (.5 + .5 * sin(vUv.x * 34. + sin(vUv.y * 5.) * 1.5)) * (1. - rim); // fine veins
      float ao = mix(.38, 1., smoothstep(0., .5, vUv.y)) * vK.w;
      if (vT.w > .5) { base = vC1 * mix(.35, 1.25, vUv.y); ao = mix(.12, 1., smoothstep(.1, .8, vUv.y)); } // feathery: dark at the root, bright at the tip
      vec3 c = lit(vP, normalize(vN), base, ao, mix(.9, .45, leaf));
      c = heartLight(c, vP, normalize(vH.xyz), base, vT.w > .5 ? vUv.y : mix(mix(.12, 1., smoothstep(0., .95, vUv.y)) * mix(1., .7, leaf), .35 + .65 * vUv.y, vH.w), vH.w);
      if (vT.w > .2 && vT.w < .5) c += vec3(1., .42, .09) * (.12 + 1.1 * smoothstep(.55, .95, vUv.y)) * vUv.y * (1. - vH.w); // stamens, lit at the tip like her lashes
      // still alight where it is newest, cooling into a real petal
      float ember = exp(-come * 7.) * (1. - smoothstep(1., 1.2, vK.x)) * (vT.w > .5 ? .25 : 1.);
      c += mix(vec3(1., .62, .30), vec3(1., .46, .52), cloud) * ember * (.2 + .8 * dust) * (uMirror > .5 ? .35 : .8);
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`));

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
      if (aS.y > .5) w = min(w, 1.) * step(uStrip, .999); // and before the heart, the stems draw back up into their flowers
      float grown = clamp(w * (aS.y > .5 ? 1. - uStrip : 1.6), 0., 1.), t = position.y * grown;
      vec3 c = along(q, t), d = normalize(along(q, t + .012) - along(q, t - .012) + 1e-6);
      vec3 x = normalize(cross(d, vec3(.13, .02, 1.))), y = cross(d, x);
      vec3 n = x * position.x + y * position.z;
      float rad = aS.z * (grown < 1. ? smoothstep(0., .08, grown - t + .01) : 1.) * (aS.y > .5 ? 1. : mix(1.1, .55, position.y));
      vP = c + n * rad * step(.001, w); vN = n; vC = aCol; vW = clamp(w, 0., 1.);
      vUv = vec2(atan(position.z, position.x) / 6.2832, t * (aS.y > .5 ? 3.4 : .8));
      gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.);
    }`, /* glsl */ `
    uniform sampler2D tDust;
    varying vec3 vP, vN, vC; varying vec2 vUv; varying float vW;
    void main() {
      if (vW <= 0.) discard;
      float grain = texture2D(tDust, vec2(vUv.x * 2., vUv.y * .9)).g, fibre = texture2D(tDust, vec2(vUv.x, vUv.y * .06)).r;
      float come = vW * 1.3 - grain * .5;
      if (come < 0.) discard;
      vec3 c = lit(vP, normalize(vN), vC * (.62 + fibre * .55), .95, .1) * .62;
      c += vec3(1., .66, .34) * exp(-come * 6.) * (1. - smoothstep(.8, 1., vW)) * (uMirror > .5 ? .2 : .5);
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`);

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
    varying vec3 vP, vN; varying float vTip; varying vec4 vH;
    void main() {
      Plant q = getPlant(aF.x);
      float x = clamp((uT - q.b0 - aF.z * q.bloom) / (q.bloom * .6), 0., 1.), o = x*x*(3. - 2.*x);
      float c = cos(aF.w), s = sin(aF.w); mat3 r = mat3(c, 0., -s, 0., 1., 0., s, 0., c);
      vec3 l = position; l.xz *= mix(.25, 1., o); // petals fold outward from a closed bead
      vP = q.p + q.m * ((aAt + r * l * aF.y * mix(.3, 1., o) * step(.001, x)) * q.scale);
      vN = q.m * r * normalize(mix(normalize(position + 1e-4), normal, .45)); vTip = tip; vH = q.tint;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.);
    }`, /* glsl */ `
    varying vec3 vP, vN; varying float vTip; varying vec4 vH;
    void main() {
      vec3 base = mix(vec3(.55, .22, .04), vec3(.46, .42, .80), smoothstep(.1, .7, vTip));
      base = mix(base, vH.rgb, vH.a);
      gl_FragColor = vec4(heartLight(lit(vP, normalize(vN), base, 1., .6), vP, normalize(vN), base, .8, vH.a), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`);

  // ---- what lies beneath the heart's petals
  const core = add(heartCore(), /* glsl */ `
    varying vec3 vP, vN, vH;
    void main() { vH = position; vP = throb(position); vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.); }`, /* glsl */ `
    uniform sampler2D tDust; uniform float uCore, uHole; varying vec3 vP, vN, vH;
    void main() {
      if (length(vH.xy - vec2(${HC[0].toFixed(3)}, ${HC[1].toFixed(3)})) < min(uHole * 3., .3)) discard; // the way through
      float come = uCore * 5.2 - (vH.y - .8) - texture2D(tDust, vH.xy * .9 + vH.z * .37).r * .9;
      if (come < 0.) discard;
      vec3 flesh = vec3(.10, .008, .014), c = heartLight(lit(vP, normalize(vN), flesh, .7, .1), vP, normalize(vN), flesh, .2, 1.) + vec3(1., .4, .2) * exp(-come * 12.) * .12;
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`);

  // ---- its arteries and veins, lit from inside
  const cords = add(heartVessels(), /* glsl */ `
    attribute float aViolet; varying vec3 vP, vN; varying float vV;
    void main() { vP = throb(position); vN = normal; vV = aViolet; gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.); }`, /* glsl */ `
    varying vec3 vP, vN; varying float vV;
    void main() {
      float front = uWake - .35 - (1.5 - (vP.y - ${HC[1].toFixed(3)}) / ${HS.toFixed(3)});
      if (front < 0.) discard;
      vec3 base = mix(vec3(.62, .008, .010), vec3(.11, .02, .46), vV);
      vec3 c = lit(vP, normalize(vN), base, 1., .3) * .7 + base * (.45 + 1.1 * uPulse.z) + vec3(1., .35, .15) * exp(-front * 7.);
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`);

  // ---- glowing dust: it wakes in the dark, drifts, and settles into petals
  const M = { to: [], from: [], look: [] }, own = plants.map(() => []);
  petals.forEach((p, i) => fine(p) || own[p.f].push(i));
  const share = (p) => (p.id === HERO || p.extra ? 0 : { peony: 1, ranunculus: 0.75, tulip: 0.7, lisianthus: 0.6, eucalyptus: 0.35, gyp: 0 }[p.kind]);
  const total = plants.reduce((a, p) => a + share(p), 0);
  for (const p of plants) {
    const hero = p.id === HERO, list = own[p.id], arms = hero ? 6 : p.extra ? 5 : 3;
    const n = p.extra ? (light ? 8 : 14) : Math.round(hero ? moteCount * 0.5 : (moteCount * 0.5 * share(p)) / total);
    for (let i = 0; i < n; i++) {
      // Most of it travels in long curling streams, near end first; the rest is loose air between them.
      const along = rnd() ** 1.15, stream = rnd() < 0.7 ? Math.floor(rnd() * arms) : -1, g = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
      M.to.push(list[Math.floor(rnd() ** (hero ? 0.8 : 0.6) * list.length)], (rnd() * 2 - 1) * 0.94, 0.06 + 0.94 * rnd() ** 0.7, Math.min(1, Math.max(0, along ** 0.55 * 0.94 + g() * 0.09)));
      const reach = hero ? 3.7 : p.extra ? 3.2 : 1.8, turnBy = p.extra ? 0 : p.phase; // the heart's dust comes in shared streams
      if (stream >= 0) {
        const a = turnBy + (stream * 6.2832) / arms + along * 2.5, r = reach * (0.16 + 0.84 * along), wide = reach * (0.02 + 0.12 * along), lean = Math.sin(stream * 2.4 + turnBy);
        M.from.push(Math.cos(a) * r + g() * wide, reach * (lean * 0.34 * along + 0.16 * Math.sin(along * 5 + stream * 1.7)) + g() * wide, Math.sin(a) * r + g() * wide);
      } else {
        const a = rnd() * 6.2832, y = rnd() * 2 - 1, r = reach * (0.2 + 0.9 * rnd() ** 0.8), flat = Math.sqrt(1 - y * y);
        M.from.push(Math.cos(a) * flat * r, y * r * 0.7, Math.sin(a) * flat * r);
      }
      // mostly the finest specks, a few larger ones, and now and then a soft out-of-focus glow
      const k = rnd(), size = k > 0.996 ? R(0.08, 0.15) : k > 0.94 ? R(0.02, 0.034) : R(0.006, 0.0155);
      M.look.push(size * (hero ? 1 : 1.25), k > 0.996 ? 0.07 : 0.25 + 0.75 * rnd() ** 1.6, rnd(), rnd());
    }
  }
  const dustGeo = new THREE.BufferGeometry();
  for (const [k, d, size] of [['position', M.from, 3], ['aTo', M.to, 4], ['aLook', M.look, 4]]) dustGeo.setAttribute(k, new THREE.Float32BufferAttribute(d, size));
  const motes = new THREE.Points(dustGeo, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor, vertexShader: BOTANY + /* glsl */ `
    attribute vec4 aTo, aLook; // petal, across, along, when | size, brightness, hue, seed
    uniform float uPx; varying vec4 vC; varying float vSoft;
    void main() {
      Petal p = getPetal(aTo.x); Plant q = getPlant(p.a.x);
      bool hero = q.knit > 5.;
      float late = p.c1.w > .5 ? .4 : 0., done = q.t0 + q.knit;
      float land = q.t0 + q.knit * (late + aTo.w * (1. - late) * .94), born = max(.15 + aLook.w * 1.6, land - (hero ? 5.2 : q.extra > .5 ? 3.4 : 2.6) * (.75 + .5 * aLook.w));
      float cool = smoothstep(done - .3, done + 2.4 + aLook.w * 1.2, uT); // once the flower is whole its dust goes out
      gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 1.; vC = vec4(0.); vSoft = 0.;
      if (uT < born || cool >= 1.) return;
      float x = clamp((uT - born) / (land - born), 0., 1.);
      float e = x*x*x*(4. - 3.*x), away = 1. - mix(x * .25, 1., e); // wanders first, then is drawn in
      vec3 T = petalWorld(q, p, unfold(q, p), aTo.y, aTo.z);
      // a slow turn round the stem that tightens as it closes in
      float turn = away * (hero ? 2.1 : 1.3) + e * (1. - e) * 1.2, c = cos(turn), s = sin(turn);
      vec3 d = position * away; d.xz = mat2(c, -s, s, c) * d.xz;
      // and air currents, shared by neighbours so they move as veils rather than as noise
      vec3 w = position * 1.3 + vec3(0., uT * .22, 0.);
      d += (vec3(sin(w.y*1.9 + w.z + uT*.5), sin(w.z*1.6 + w.x*1.2 + uT*.41), sin(w.x*1.8 + w.y + uT*.46))
          + .4 * vec3(sin(w.z*4.1 - uT*.7 + aLook.w*3.), sin(w.x*3.7 + uT*.8 + aLook.w*3.), sin(w.y*4.3 - uT*.6))) * .3 * smoothstep(0., .55, away);
      vec3 P = T + d + (uEye1 - T) * .004 * e;
      float twinkle = .72 + .28 * sin(uT * (1.6 + aLook.w * 2.6) + aLook.z * 40.);
      float glow = aLook.y * twinkle * smoothstep(0., .22, x) * mix(.8, 1.15, e) * mix(1., .2, smoothstep(land - .25, land + .5, uT)) * (1. - cool) * (aLook.x > .06 ? 1. - e : 1.);
      vec3 gold = mix(vec3(1., .47, .13), vec3(1., .66, .30), aLook.w), blush = mix(vec3(1., .27, .35), vec3(1., .50, .53), aLook.w);
      vec3 hue = mix(gold, blush, smoothstep(.42, .62, aLook.z));
      vC = vec4(mix(hue, p.c1.rgb, .3 * e), glow);
      vSoft = step(.08, aLook.x);
      vec4 m = modelViewMatrix * vec4(P, 1.);
      gl_Position = projectionMatrix * m;
      float px = aLook.x * 3.4 * mix(1., .62, e) * uPx * projectionMatrix[1][1] / max(.4, -m.z);
      vC.a *= min(1., px * px / 9.); gl_PointSize = clamp(px, 3., 150.); // specks under three pixels dim instead of shimmering
    }`.replace('uniform float uPx;', 'uniform float uPx; uniform vec3 uEye1;'), fragmentShader: /* glsl */ `
    precision highp float;
    uniform float uMirror; varying vec4 vC; varying float vSoft;
    void main() {
      float d = length(gl_PointCoord - .5) * 2.;
      if (d > 1. || vC.a < .004) discard;
      float edge = (1. - d) * (1. - d), core = exp(-d * d * 26.);
      float c = mix(core * 1.5 + exp(-d * 4.2) * .34 * edge, edge * edge, vSoft);
      gl_FragColor = vec4(mix(vC.rgb, vec3(1., .93, .84), core * .3 * (1. - vSoft)) * c * vC.a * (uMirror > .5 ? .5 : 1.), 1.);
      #include <colorspace_fragment>
    }` }));
  motes.material.uniforms = { ...U, uEye1: U.uEye };
  motes.frustumCulled = false; motes.renderOrder = 3; group.add(motes);
  // The light all that dust gives off together: a soft breath round the first flower while it forms.
  const aura = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: BOTANY + /* glsl */ `
    uniform float uAura; varying vec2 v; varying float vG;
    void main() {
      Plant q = getPlant(${HERO.toFixed(1)}); v = position.xy;
      float done = q.t0 + q.knit;
      vG = smoothstep(q.t0 - .6, q.t0 + q.knit * .7, uT) * (1. - smoothstep(done - .4, done + 3.4, uT)) * (.92 + .08 * sin(uT * 1.7));
      float bunch = smoothstep(0., 1., uGather) * (1. - smoothstep(0., .3, uHeart)); // and it stays, wider, behind the finished bouquet
      vG = max(vG, bunch * (.78 + .08 * sin(uT * 1.3)));
      bool heart = uAura > 0.; if (heart) vG = uAura * (1. + .9 * uPulse.z);
      vec4 m = modelViewMatrix * vec4(heart ? HC : mix(q.p + q.dir * .28, HC + vec3(0., .1, 0.), bunch), 1.); m.xy += position.xy * (heart ? 3.3 : mix(1.75, 3.7, bunch)); m.z -= heart ? 1.6 : mix(.5, 1.6, bunch);
      gl_Position = vG > 0. ? projectionMatrix * m : vec4(2., 2., 2., 1.);
    }`, fragmentShader: /* glsl */ `
    precision highp float;
    uniform float uMirror, uAura, uWake; varying vec2 v; varying float vG;
    void main() {
      float d = length(v), f = max(0., 1. - d);
      float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
      if (uAura > 0.) { // a deep red breath behind the heart, once it wakes
        vec3 g = vec3(.05, .005, .011) * exp(-d * d * 4.) * smoothstep(.4, 3.2, uWake) * vG;
        gl_FragColor = vec4(max(vec3(0.), g * f * 1.5 * (uMirror > .5 ? .5 : 1.) + (n - .5) / 220. * f), 1.);
      } else
      gl_FragColor = vec4(max(vec3(0.), (vec3(.050, .006, .010) * exp(-d * d * 7.) + vec3(.012, .002, .005) * f) * f * vG * (uMirror > .5 ? .5 : 1.) + (n - .5) / 220. * f), 1.);
      #include <colorspace_fragment>
    }` }));
  aura.frustumCulled = false; aura.renderOrder = -1; group.add(aura);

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
    const dusty = motes.visible;
    motes.visible = aura.visible = false;
    stage.add(group);
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(stage, sun); renderer.setRenderTarget(null);
    home.add(group);
    motes.visible = dusty; aura.visible = true;
    for (const c of casters) c.mesh.material = c.mat;
  }
  // Show only what each part of the film needs.
  function moment(S) {
    const on = S.t > BEATS.heart, small = S.heart >= 1, show = (list, yes) => list.forEach((m) => (m.visible = yes));
    show(near, !small && S.t > 0.5); motes.visible = (S.t > 0 && S.t < 32) || (on && S.t < BEATS.heart + 12.4); show(far, small); show(extra, on); core.visible = S.core > 0; cords.visible = S.wake > 0;
    U.uHeart.value = S.heart; U.uStrip.value = S.strip; U.uCore.value = S.core; U.uAura.value = S.aura; U.uWake.value = S.wake; U.uHole.value = S.hole; U.uGold.value = S.gold;
  }
  return { group, U, shadows, moment };
}
