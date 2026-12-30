import '@fontsource/la-belle-aurore/latin-400.css';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { createBouquet } from './bouquet.js';
import { createRibbon } from './ribbon.js';
import { createLetter } from './letter.js';
import { createAir } from './air.js';
import { createName } from './name.js';
import { HC, beat } from './heart.js';
import { BEATS, plants } from './plants.js';
import { createEye } from './eye.js';
import { createSound } from './sound.js';
import { EYES, LAST, MESSAGE, NAME, OPENING, SONG } from './words.js';

const params = new URLSearchParams(location.search); // ?t=30 freezes a moment, ?speed=4 hurries (both for testing)
const phone = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;

async function start() {
  await Promise.race([document.fonts.load('40px "La Belle Aurore"'), new Promise((r) => setTimeout(r, 4000))]);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.autoClear = false;
  document.body.prepend(renderer.domElement);
  let ratio = Math.min(devicePixelRatio || 1, 2);
  const scene = new THREE.Scene(), root = new THREE.Group(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 160);
  scene.add(root);
  const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; pmrem.dispose(); scene.environmentIntensity = 0.42;
  const key = new THREE.DirectionalLight('#ffeedd', 2.3); key.position.set(-4.4, 7, 5.5); const rim = new THREE.DirectionalLight('#f0b8b8', 1.1); rim.position.set(5, 3, -5);
  scene.add(key, rim);

  const bouquet = createBouquet({ renderer, motes: phone ? 16000 : 26000, light: phone });
  const ribbon = createRibbon(), post = createLetter(), air = createAir(ratio, phone ? 110 : 170);
  const name = createName(NAME.replace(' ', '\u2009'), [0.95, 0.1, 0.09]), eyes = createName(EYES, [1, 0.42, 0.08], 1.1), vision = createEye({ light: phone, px: 1000 });
  const FAR = 90; vision.root.position.set(HC[0], HC[1], HC[2] - FAR); scene.add(vision.root, eyes.mesh); // the eye waits far behind the heart
  root.add(name.mesh, bouquet.group, ribbon.group, post.root, air.group);
  const { U } = bouquet;

  // A near-black room with a breath of rose light, and a floor polished like a mirror.
  const full = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), roomScene = new THREE.Scene(), lampU = { uAsp: { value: 1 }, uGlow: { value: 0 }, uDark: { value: 0 } }, floorU = { uGone: { value: 0 } };
  roomScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: lampU, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: 'varying vec2 v; uniform float uDark; uniform float uAsp,uGlow; void main(){ vec2 p=(v-vec2(0.,.12))*vec2(min(uAsp,1.4),1.); float d=exp(-dot(p,p)*1.7); float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); gl_FragColor=vec4(mix(vec3(.016,.012,.018),vec3(.215,.030,.072),d*d*uGlow)+(n-.5)/200.,1.); gl_FragColor.rgb*=1.-uDark; }' })));
  const floorScene = new THREE.Scene(), floor = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.ShaderMaterial({ uniforms: floorU, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 p; uniform float uGone; void main(){ float d=length(p.xy); gl_FragColor=vec4(mix(vec3(.018,.012,.016)+vec3(.05,.014,.022)*exp(-d*d*.16),vec3(.016,.012,.018),uGone), mix(mix(.6,.0,smoothstep(7.,24.,d)),1.,uGone)); }' }));
  floor.rotation.x = -Math.PI / 2; floorScene.add(floor);

  // ---------------------------------------------------------------- the film
  const S = { t: 0, gather: 0, wrap: 0, tail: 0, bow: 0, gold: 0, petals: 0, glow: 0.25, arrive: 0, flap: 0, slide: 0, lift: 0, unfold: 0, pen: 0, touch: 0, strip: 0, heart: 0, core: 0, aura: 0, wake: 0, fall: 1, beat: 0, name: 0, bye: 0, still: 0, hole: 0, el: 90, near: 0, face: 0, iris: 0.3, blue: 0, dawn: 0, dim: 0, eyes: 0, shut: 0, dark: 0, last: 0, last2: 0 };
  // r: distance, w: width that must fit on screen, el/az: angles in degrees, x/y/z: what we look at
  const cam = { r: 6.4, w: 2.9, az: -8, el: 3, x: 0, y: 3.55, z: 0.1, aside: 0 };
  const HEART = 77, EYE = 103, END = 120, tl = gsap.timeline({ paused: true, defaults: { ease: 'sine.inOut' } });
  const go = (at, dur, to, ease) => tl.to(cam, { duration: dur, ...to, ...(ease && { ease }) }, at);
  tl.to(S, { t: END, duration: END, ease: 'none' }, 0);
  tl.to(S, { glow: 0.6, duration: 9 }, 1);
  // The hero, close, as in the reel: glowing dust, bud, then petals peeling open.
  go(0, 9.6, { r: 3.6, w: 1.6, az: 6, el: 6, y: 3.62 });
  go(9.6, 5.4, { r: 3.8, w: 2.05, az: -16, el: 20, y: 3.62 });
  // Everything else answers.
  go(15, 8, { r: 10.2, w: 5, az: 22, el: 13, y: 2.8, z: 0 });
  tl.to(S, { glow: 1, duration: 8 }, 15);
  go(23, 4, { az: 34, r: 9.6, w: 4.7 }, 'sine.inOut');
  tl.to(S, { gather: 1, duration: 4.4, ease: 'power1.inOut' }, BEATS.gather);
  go(27, 3.2, { r: 5.6, w: 2.5, az: 8, el: 7, y: 1.75, z: 0.1 });
  tl.to(S, { wrap: 1, duration: 1.9, ease: 'power1.inOut' }, BEATS.ribbon + 0.3);
  tl.to(S, { tail: 1, duration: 1.3, ease: 'power2.out' }, BEATS.ribbon + 1.9);
  tl.to(S, { bow: 1, duration: 1.7, ease: 'back.out(1.3)' }, BEATS.ribbon + 2.3);
  // The finished bouquet: around it, and over the top.
  go(33.2, 2.6, { r: 7.6, w: 4.5, az: -20, el: 46, y: 2.9, z: 0 });
  go(35.8, 3.6, { r: 9.8, w: 4.1, az: 0, el: 8, y: 2.2 });
  tl.to(S, { petals: END, duration: END, ease: 'none' }, BEATS.beauty);
  tl.to(S, { gold: 1, duration: 4 }, BEATS.beauty);
  // The letter.
  const L = BEATS.letter;
  tl.to(cam, { aside: 1, el: 7.5, r: 10.8, duration: 3.2 }, L - 0.8);
  tl.to(S, { arrive: 1, duration: 2.4, ease: 'power2.out' }, L);
  tl.to(S, { flap: 1, duration: 1.9 }, L + 2.5);
  tl.to(S, { slide: 1, duration: 1.8, ease: 'power2.inOut' }, L + 4.1);
  tl.to(S, { lift: 1, duration: 1.8, ease: 'power2.inOut' }, L + 5.7);
  tl.to(S, { unfold: 1, duration: 2.1, ease: 'power1.inOut' }, L + 6.8);
  tl.to(S, { pen: 1, duration: 5.2, ease: 'none' }, L + 9.1);
  tl.call(() => { document.getElementById('said').textContent = MESSAGE.join(' '); }, null, L + 14.4);
  // The letter folds itself away and leaves.
  const F = BEATS.farewell, K = BEATS.heart;
  tl.to(S, { unfold: 0, duration: 1.3, ease: 'power1.inOut' }, F);
  tl.to(S, { lift: 0, duration: 1.4, ease: 'power2.inOut' }, F + 0.7);
  tl.to(S, { slide: 0, duration: 1.1, ease: 'power1.inOut' }, F + 1.7);
  tl.to(S, { flap: 0, duration: 0.8 }, F + 2.5);
  tl.to(S, { arrive: 0, duration: 2, ease: 'power2.in' }, F + 2.7);
  // The ribbon unties, the stems draw up, and the flowers rise and become a heart.
  tl.to(S, { bow: 0, duration: 1.1, ease: 'power2.in' }, BEATS.untie);
  tl.to(S, { tail: 0, duration: 1, ease: 'power2.in' }, BEATS.untie + 0.7);
  tl.to(S, { wrap: 0, duration: 1.3, ease: 'power1.inOut' }, BEATS.untie + 1.2);
  tl.to(S, { strip: 1, duration: 2.8 }, K - 0.2);
  tl.to(S, { heart: 1, duration: 7, ease: 'none' }, K);
  tl.to(S, { core: 1, duration: 5.2, ease: 'none' }, K + 2.6);
  tl.to(S, { fall: 0, duration: 4 }, K);
  tl.to(S, { glow: 0.22, duration: 6 }, K);
  tl.to(S, { aura: 1, duration: 5 }, K + 2.6);
  // It hangs dark for a moment; then light runs down it, and it lives.
  tl.to(S, { wake: 3.7, duration: 3.8, ease: 'power1.inOut' }, BEATS.wake);
  tl.to(S, { beat: 1, duration: 4, ease: 'power1.in' }, BEATS.pulse); // faint at first, then sure of itself
  go(F + 0.6, 6.2, { aside: 0, r: 10.4, w: 4.4, el: 9, az: -22, y: 2.3 });
  go(F + 6.8, 12, { r: 7.7, w: innerWidth > innerHeight ? 2.35 : 2.6, el: 5, az: 12, y: 2.2 });
  tl.to(S, { name: 1.16, duration: 3.5, ease: 'none' }, BEATS.name);
  tl.call(() => { document.getElementById('said').textContent = NAME; }, null, BEATS.name + 3);
  // Into the heart. It opens on a beat, and we fall straight through it, into the dark,
  // toward one small blue light. One unbroken movement from here to the last frame.
  const D = BEATS.dive;
  tl.to(S, { bye: 1, duration: 1.7 }, D - 2);
  tl.to(S, { still: 1, duration: 3 }, D - 2.6);
  tl.to(cam, { az: 0, el: 0, duration: 3 }, D - 2.6);
  tl.to(S, { glow: 0, duration: 3 }, D - 1.2);
  tl.to(S, { hole: 1.2, duration: 2.7, ease: 'power2.in' }, D + 0.1);
  tl.to(S, { aura: 0.001, duration: 1.7 }, D - 0.6);
  tl.to(S, { gold: 0, duration: 3 }, D);
  tl.to(S, { blue: 1, duration: 1.9 }, D + 0.2);
  // Down over the field of flowers, then the light comes...
  tl.to(S, { el: 13, duration: 4.4 }, D + 6.4);
  tl.to(S, { iris: 1, duration: 5 }, D + 6.6);
  tl.to(S, { dawn: 17, duration: 7, ease: 'power2.in' }, BEATS.dawn);
  // ...and we rise, and it is looking at her.
  tl.to(S, { el: 90, near: 1, duration: 6.4 }, BEATS.rise);
  tl.to(S, { face: 1, dim: 1, duration: 4 }, BEATS.rise + 3.6);
  tl.to(S, { eyes: 1.16, duration: 3.4, ease: 'none' }, BEATS.eyes);
  tl.call(() => { document.getElementById('said').textContent = EYES; }, null, BEATS.eyes + 3);
  // It looks at her a while longer, then closes, slowly, and there are only the last words.
  tl.to(S, { shut: 1, duration: 2.6, ease: 'sine.inOut' }, 106.6);
  tl.to(S, { dark: 1, duration: 3 }, 108.6);
  tl.to(S, { last: 1.16, duration: 3.6, ease: 'none' }, 112.2);
  tl.to(S, { last2: 1.16, duration: 2.8, ease: 'none' }, 115.8);
  tl.call(() => { document.getElementById('said').textContent = LAST.join(', '); }, null, 118.6);
  tl.timeScale(Number(params.get('speed')) || 1);

  // ---------------------------------------------------------------- her hand on it
  const hand = { az: 0, el: 0, taz: 0, tel: 0, x: 0, y: 0, down: false };
  const el = renderer.domElement;
  el.addEventListener('pointerdown', (e) => { hand.down = true; hand.x = e.clientX; hand.y = e.clientY; try { el.setPointerCapture(e.pointerId); } catch {} });
  el.addEventListener('pointermove', (e) => { if (!hand.down) return; hand.taz -= (e.clientX - hand.x) * 0.28; hand.tel = Math.max(-8, Math.min(66, hand.tel + (e.clientY - hand.y) * 0.22)); hand.x = e.clientX; hand.y = e.clientY; });
  for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, () => (hand.down = false));

  // Her opening line: it arrives word by word, waits to be read, then lifts away. The film starts at 0.
  const LEAD = 6.4, opening = document.getElementById('opening');
  const said = OPENING.flatMap((phrase) => {
    const line = document.createElement('b'); opening.append(line, ' ');
    return phrase.split(' ').map((w) => { const s = document.createElement('span'); s.textContent = w; line.append(s, ' '); return s; });
  });
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  function speak(time) {
    opening.style.display = time < 0 ? '' : 'none';
    if (time < 0) said.forEach((s, i) => {
      const on = ease((time + LEAD - 0.4 - i * 0.16) / 0.8), off = ease((time + 1.35 - i * 0.05) / 0.9);
      s.style.opacity = on * (1 - off); s.style.transform = `translateY(${((1 - on) * 0.25 - off * 0.3).toFixed(3)}em)`; s.style.filter = on * (1 - off) < 1 ? `blur(${((1 - on) * 5 + off * 7).toFixed(2)}px)` : 'none';
    });
  }

  let aspect = 1, wide = true;
  function size() {
    aspect = innerWidth / innerHeight; wide = aspect > 1;
    renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false);
    U.uPx.value = vision.U.uPx.value = (innerHeight * ratio) / 2; camera.aspect = aspect; camera.updateProjectionMatrix(); lampU.uAsp.value = aspect;
  }
  addEventListener('resize', size); size();

  const mix = THREE.MathUtils.lerp, rad = THREE.MathUtils.degToRad, tan = Math.tan(rad(15));
  const eye = new THREE.Vector3(), aim = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3();
  // Where the envelope rests and the letter opens: beside the bouquet, or at its foot on a phone.
  const rest = () => (wide ? { env: [2.95, 1.2, 0.8], envR: [-0.06, -0.24, -0.09], envS: 1, page: [3.08, 2.55, 1.2], pageR: [-0.03, -0.2, 0.025], pageS: 1.42, down: -0.42 }
    : { env: [0, 0.5, 2.1], envR: [-0.1, 0.06, -0.05], envS: 1.12, page: [0, 0.5, 2.6], pageR: [-0.1, 0, 0.018], pageS: 1.62, down: -0.35 });

  function pose(time) {
    speak(time);
    U.uT.value = S.t + Math.max(0, time - END); U.uGather.value = S.gather;
    const live = U.uT.value;
    ribbon.set(S); bouquet.moment(S);
    beat(Math.max(0, live - BEATS.pulse) * 1.02 % 1, U.uPulse.value).multiplyScalar(S.beat); // about 61 beats a minute
    air.set(live + 1 + Math.min(0, time), S.gold, S.petals + Math.max(0, time - END), S.fall);
    lampU.uGlow.value = S.glow; lampU.uDark.value = S.blue;

    const k = rest(), env = post.envelope, pg = post.letter, bob = Math.sin(live * 0.9) * 0.018;
    post.root.visible = S.arrive > 0;
    const far = 1 - S.arrive;
    env.position.set(k.env[0] + far * (wide ? 3.4 : 2.6), k.env[1] + far * 1.3 + bob + k.down * S.lift, k.env[2] + far * 1.4 - S.lift * 0.25);
    env.rotation.set(k.envR[0] + far * 0.7, k.envR[1] - far * 2.6, k.envR[2] + far * 0.8);
    env.scale.setScalar(k.envS * mix(0.7, 1, S.arrive));
    post.flap.rotation.x = S.flap * -2.96; post.flap.position.set(0, 0.54 - S.flap * 0.012, -S.flap * 0.012);
    post.fold(S.unfold); post.pen.value = S.unfold > 0.03 ? S.pen : 0;
    // Rides inside the envelope, then rises out of it and comes forward to be read.
    env.updateMatrix(); pg.visible = S.flap > 0.4;
    A.set(0, mix(-0.26, 0.78, S.slide), 0.002).applyMatrix4(env.matrix); B.set(...k.page); B.y += bob * 0.7;
    pg.position.lerpVectors(A, B, S.lift); pg.position.z += Math.sin(S.lift * Math.PI) * 0.25;
    pg.rotation.set(mix(env.rotation.x, k.pageR[0], S.lift), mix(env.rotation.y, k.pageR[1], S.lift), mix(env.rotation.z, k.pageR[2], S.lift));
    pg.scale.setScalar(mix(env.scale.x * 0.98, k.pageS, S.lift));

    hand.az += (hand.taz - hand.az) * 0.09; hand.el += (hand.tel - hand.el) * 0.09;
    if (!hand.down) { hand.taz *= 0.992; hand.tel *= 0.992; } // it drifts back to its best side
    const drift = Math.max(0, Math.min(1, (live - HEART + 3) / 6)) * Math.sin((live - HEART) * 0.16) * 14; // an unhurried turn, side to side
    const w = mix(cam.w, wide ? 8.3 : 4.25, cam.aside), r = Math.max(cam.r, w / (2 * tan * aspect));
    const calm = 1 - S.still, az = rad(cam.az + (hand.az + drift) * calm), e = rad(Math.max(1.5 * calm, Math.min(80, cam.el + hand.el * calm)));
    aim.set(cam.x + cam.aside * (wide ? 1.4 : 0), mix(cam.y, wide ? 2.2 : 1.62, cam.aside), cam.z);
    aim.y -= S.heart * (wide ? 0.2 : 0.3) * calm; aim.y = mix(aim.y, HC[1], S.still); // room for the words
    eye.set(Math.sin(az) * Math.cos(e), Math.sin(e), Math.cos(az) * Math.cos(e)).multiplyScalar(r).add(aim);
    eye.y = Math.max(0.15, eye.y);
    camera.position.copy(eye); camera.lookAt(aim); camera.updateMatrixWorld();
    if (live > BEATS.dive) fly(live, r);
    look(live);
    // The words always face her, just under the heart.
    name.U.uPen.value = S.name; name.U.uFade.value = 1 - S.bye; name.U.uPulse.value = U.uPulse.value.z;
    A.setFromMatrixColumn(camera.matrixWorld, 1); B.setFromMatrixColumn(camera.matrixWorld, 2);
    name.mesh.position.set(...HC).addScaledVector(A, wide ? -1.42 : -1.6).addScaledVector(B, 1.3); name.mesh.quaternion.copy(camera.quaternion); name.mesh.scale.setScalar(wide ? 0.58 : 0.66);
  }

  // From the heart to the eye. dist: how far from the eye; S.el: 90 faces it, 13 skims the flowers.
  const turn = new THREE.Euler(0, 0, 0, 'ZXY');
  const span = (w, h) => Math.max(w / (2 * tan * aspect), h / (2 * tan)); // the distance at which that much is in view
  function fly(live, from) {
    const x = Math.min(1, (live - BEATS.dive) / 9.6), gone = 1 - (1 - x ** 3) ** 2.2; // slow through the petals, fast through the dark, gentle on arrival
    const low = span(3.4, 3.1), front = span(wide ? 7.8 : 6.1, wide ? 6.6 : 6), to = mix(low, front, S.near), dist = mix(FAR + from, to, gone);
    const idle = Math.max(0, live - EYE + 4), sway = Math.sin(idle * 0.21) * 3 * Math.min(1, idle / 6);
    turn.set(rad(90 - S.el) + rad(hand.el * 0.35) * S.face, rad(hand.az * 0.35 + sway) * S.face, rad((1 - Math.abs(S.el - 13) / 77) * -7));
    camera.quaternion.setFromEuler(turn);
    aim.set(0, S.near * (wide ? -0.02 : -0.55), 0.35 * (1 - S.el / 90)).add(vision.root.position);
    eye.set(0, 0, dist).applyQuaternion(camera.quaternion).add(aim);
    camera.position.copy(eye); camera.updateMatrixWorld();
    vision.U.uFog.value = mix(9, front + 3, S.near) + low * 0.55 * (1 - S.near);
  }
  // What the eye does: it glances about, follows her finger, and blinks.
  const glance = (n) => { const v = Math.sin(n * 91.7) * 43758.5453; return v - Math.floor(v); };
  function look(live) {
    const V = vision.U, t = live - BEATS.eyes;
    vision.root.visible = live > BEATS.dive && S.blue > 0; root.visible = !(live > BEATS.dive && eye.z < HC[2] - 2.4);
    if (!vision.root.visible) { eyes.mesh.visible = false; return; }
    V.uT.value = live; V.uDawn.value = S.dawn; V.uIris.value = S.iris; V.uGlow.value = S.blue; V.uDim.value = S.dim; V.uWord.value = wide ? -2.15 : -2.85; V.uPulse.value = U.uPulse.value.z;
    V.uCam.value.copy(eye).sub(vision.root.position);
    let gx = 0, gy = 0, shut = 0;
    if (t > 0) {
      const n = Math.floor(t / 2.7), k = ease((t - n * 2.7) / 0.16), at = (i) => (i < 1 || i % 3 === 0 ? [0, 0] : [(glance(i) - 0.5) * 0.42, (glance(i + 40) - 0.5) * 0.16]), a = at(n - 1), b = at(n);
      gx = mix(a[0], b[0], k); gy = mix(a[1], b[1], k);
      for (const [every, first] of [[5.4, 4.1], [16.2, 4.52]]) { const p = (t - first) % every; if (t > first && p < 0.42) shut = Math.max(shut, p < 0.13 ? ease(p / 0.13) : 1 - ease((p - 0.17) / 0.25)); } // now and then, twice
    }
    V.uGaze.value.set(gx - Math.max(-0.4, Math.min(0.4, hand.az * 0.012)), gy + Math.max(-0.2, Math.min(0.2, hand.el * 0.008)));
    V.uOpen.value = 1 - Math.max(shut, S.shut); V.uPupil.value = 0.035 * Math.sin(live * 0.7) + 0.03 * U.uPulse.value.z * S.face + 0.05 * (1 - S.face) + 0.06 * S.face;
    eyes.mesh.visible = S.eyes > 0; eyes.U.uPen.value = S.eyes; eyes.U.uPulse.value = U.uPulse.value.z;
    A.setFromMatrixColumn(camera.matrixWorld, 1); B.setFromMatrixColumn(camera.matrixWorld, 2);
    eyes.mesh.position.copy(vision.root.position).addScaledVector(A, wide ? -2.0 : -2.5).addScaledVector(B, 1.4); eyes.mesh.quaternion.copy(camera.quaternion); eyes.mesh.scale.setScalar(wide ? 0.8 : 1.3);
  }

  // The dark she ends in, and what is written there.
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1), night = new THREE.Scene(), last = LAST.map((l) => createName(l, [1, 0.42, 0.08], 1.1));
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshBasicMaterial({ color: 0, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); shade.renderOrder = -1;
  night.add(shade, ...last.map((l) => l.mesh));
  function ending() {
    flat.left = -aspect; flat.right = aspect; flat.updateProjectionMatrix(); shade.material.opacity = S.dark;
    const s = Math.min(0.92, aspect * 0.86);
    last.forEach((l, i) => { l.mesh.visible = (i ? S.last2 : S.last) > 0; l.U.uPen.value = i ? S.last2 : S.last; l.U.uPulse.value = 0.5 + 0.5 * Math.sin(U.uT.value * 1.1); l.mesh.scale.setScalar(s * (i ? 0.8 : 1)); l.mesh.position.y = 0.08 + s * (i ? -0.24 : 0.2); });
    renderer.render(night, flat);
  }

  let frames = 0;
  function draw() {
    if (S.dark === 1) { renderer.clear(); ending(); return; } // nothing else is left to see
    const here = root.visible, floored = S.bye < 1;
    if (here && frames++ % (phone ? 4 : 2) === 0) bouquet.shadows();
    renderer.clear(); renderer.render(roomScene, full);
    // First the reflection: the same world, upside down, under a dark polish.
    if (floored) {
    const v = vision.root.visible; vision.root.visible = eyes.mesh.visible = false; floorU.uGone.value = S.bye;
    root.scale.y = -1; U.uMirror.value = 1; U.uEye.value.copy(eye).setY(-eye.y); post.root.visible &&= wide; post.letter.visible &&= S.lift < 0.02; name.mesh.visible = false;
    renderer.render(scene, camera);
    renderer.render(floorScene, camera); renderer.clearDepth(); vision.root.visible = v; eyes.mesh.visible = v && S.eyes > 0;
    }
    root.scale.y = 1; U.uMirror.value = 0; U.uEye.value.copy(eye); post.root.visible = S.arrive > 0; post.letter.visible = S.flap > 0.4; name.mesh.visible = S.name > 0 && S.bye < 1;
    renderer.render(scene, camera);
    if (S.dark > 0) ending();
  }

  if (params.has('t')) {
    tl.seek(Math.max(0, Math.min(Number(params.get('t')), END - 0.001)), true);
    window.__show = (t, view) => { tl.seek(Math.max(0, Math.min(t, END - 0.001)), true); if (view) Object.assign(cam, view); hand.az = hand.taz; hand.el = hand.tel; pose(t); frames = 0; draw(); };
    window.__show(Number(params.get('t'))); addEventListener('resize', () => window.__show(tl.time()));
  } else {
    // Rehearse once, unseen, so nothing has to load or compile when its moment comes.
    for (const t of [L + 6, K + 4, HEART, D + 3, EYE, 110, END - 0.01, 0]) { tl.seek(t, true); pose(t || -LEAD); draw(); }
    let time = -LEAD, then = 0, slow = 0, seen = 0, playing = false;
    const sound = createSound({ song: SONG, beats: BEATS, lead: LEAD, end: END }), open = document.getElementById('open'), again = document.getElementById('again');
    const begin = () => { time = -LEAD; playing = true; hand.taz = hand.tel = 0; document.getElementById('said').textContent = ''; sound.open(); for (const b of [open, again]) { b.classList.remove('on'); b.tabIndex = -1; b.blur(); } };
    open.addEventListener('click', begin); again.addEventListener('click', begin); open.classList.add('on'); window.__loud = () => sound.level();
    renderer.setAnimationLoop((now) => {
      const dt = Math.min(0.1, then ? (now - then) / 1000 : 0); then = now;
      if (playing) time += dt * tl.timeScale(); tl.time(Math.max(0, Math.min(time, END)), false);
      // If a phone struggles, soften the resolution rather than drop frames.
      if (++seen > 40 && dt < 0.1) { slow = slow * 0.97 + dt * 0.03; if (slow > 0.024 && ratio > 1.3 && seen > 90) { ratio = Math.max(1.25, ratio - 0.25); seen = 0; slow = 0.016; size(); } }
      pose(time); draw(); window.__time = time;
      if (playing) { sound.at(time, Math.max(0, U.uT.value - BEATS.pulse) * 1.02, S.beat); if (time > END && !again.classList.contains('on')) { again.classList.add('on'); again.tabIndex = 0; } }
    });
  }
  window.__plants = plants; window.__info = () => ({ ...renderer.info.render, ratio }); window.__ready = true;
}

start().catch((e) => {
  console.error(e);
  const p = document.createElement('p'); p.id = 'sorry'; p.textContent = 'This needs a browser with 3D graphics. Try opening it in Safari or Chrome.'; document.body.append(p);
});
