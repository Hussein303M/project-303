// What hangs in the air: gold dust, and petals coming down.
import * as THREE from 'three';

export function createAir(px, count) {
  const group = new THREE.Group();
  const n = count, seed = new Float32Array(n * 4), at = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = 0.5 + 3.4 * Math.sqrt(Math.random()); at.set([Math.cos(a) * r, Math.random() * 5.6, Math.sin(a) * r], i * 3); seed.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
  const U = { uT: { value: 0 }, uGold: { value: 0 }, uPx: { value: px } };
  const gold = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 seed; uniform float uT, uGold, uPx; varying float vA; varying float vW;
      void main() { vec3 p = position; p.y = mod(p.y + uT * (.05 + .1 * seed.x), 5.6) + .05; p.x += sin(uT * .32 + seed.y * 40.) * .24; p.z += cos(uT * .27 + seed.z * 40.) * .24;
        float show = step(seed.w, .22 + .78 * uGold); vW = uGold;
        vA = show * (.3 + .7 * pow(.5 + .5 * sin(uT * (.7 + seed.x) + seed.y * 30.), 2.)) * smoothstep(0., 1., uT) * smoothstep(0., .5, p.y) * smoothstep(5.65, 4.8, p.y);
        vec4 m = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m;
        gl_PointSize = uPx * (seed.z * seed.z * 46. + 15.) / -m.z * 2.2; }`,
    fragmentShader: `varying float vA, vW; void main() { float d = length(gl_PointCoord - .5) * 2.; float c = exp(-d * d * 13.) + exp(-d * 4.5) * .22 * (1. - d); if (d > 1.) discard;
      gl_FragColor = vec4(mix(vec3(.8, .74, .72), vec3(1., .72, .36), .35 + .65 * vW) * c * vA * 1.7, 1.); }`,
  }));
  gold.frustumCulled = false; gold.renderOrder = 5; group.add(gold);

  const m = 46, pg = new THREE.PlaneGeometry(1, 1, 6, 8), p = pg.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = p.getY(i) + 0.5, u = p.getX(i) * 2, w = v ** 0.6 * Math.sqrt(Math.max(0, 1 - v ** 5)) + 0.08 * (1 - v); p.setXYZ(i, u * w * 0.5, v - 0.5, 0.22 * u * u * w + 0.35 * (v - 0.4) ** 2 + 0.03 * Math.sin(u * 5 + v * 4) * v); }
  pg.computeVertexNormals();
  const fall = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.75, side: THREE.DoubleSide, envMapIntensity: 0.7 }), m);
  fall.instanceMatrix.setUsage(THREE.DynamicDrawUsage); // rewritten every frame
  fall.frustumCulled = false; group.add(fall);
  const drops = Array.from({ length: m }, (_, i) => { const a = Math.random() * 6.283, r = 0.7 + 2.6 * Math.random(); fall.setColorAt(i, new THREE.Color(['#c40d14', '#e8281c', '#7c3aa6', '#8a0a18', '#b3aee0'][i % 5])); return { x: Math.cos(a) * r, z: Math.sin(a) * r, v: 0.32 + 0.4 * Math.random(), s: 0.1 + 0.13 * Math.random(), o: Math.random() * 6.4, p: Math.random() * 6.283, w: 0.6 + Math.random() }; });
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pos = new THREE.Vector3(), sc = new THREE.Vector3();
  return {
    group,
    set(t, goldness, petalT, amount = 1) { // petalT: seconds since petals began to fall
      U.uT.value = t; U.uGold.value = goldness; fall.visible = petalT > 0 && amount > 0;
      if (!fall.visible) return;
      drops.forEach((d, i) => {
        const span = 6.4, y0 = petalT * d.v - d.o * 0.8, y = 5.9 - (((y0 % span) + span) % span), born = y0 > 0 ? 1 : 0;
        const sway = petalT * d.w + d.p;
        pos.set(d.x + Math.sin(sway) * 0.34, y, d.z + Math.cos(sway * 0.8) * 0.28);
        e.set(Math.sin(sway * 1.1) * 1.2 + 0.6, sway * 0.7, Math.cos(sway) * 0.9); q.setFromEuler(e);
        const k = d.s * amount * born * Math.min(1, Math.max(0, y / 0.35)) * Math.min(1, (5.9 - y) * 2.5);
        fall.setMatrixAt(i, M.compose(pos, q, sc.setScalar(Math.max(k, 1e-5))));
      });
      fall.instanceMatrix.needsUpdate = true;
    },
  };
}
