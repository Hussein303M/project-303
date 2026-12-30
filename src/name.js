// Words handwritten in light, on one line or several.
import * as THREE from 'three';
import { handwriting } from './writing.js';

export function createName(text, halo, spread = 2) {
  const lines = [text].flat(), tall = lines.length > 1 ? 720 : 480, ink = handwriting(lines, tall, lines.length > 1 ? [0.42, 0.74] : [0.55], 270);
  // a soft copy of the writing, for its glow
  const w = 200, h = tall / 6, c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(ink.alpha.image, 0, 0, w, h);
  const px = g.getImageData(0, 0, w, h).data, a = new Float32Array(w * h).map((_, i) => px[i * 4 + 3]);
  const blur = (src, r) => {
    for (const [n, m, sx, sy] of [[w, h, 1, w], [h, w, w, 1]]) for (let pass = 0; pass < 3; pass++) {
      const out = new Float32Array(w * h);
      for (let j = 0; j < m; j++) { let sum = 0; for (let i = -r; i < n; i++) { if (i + r < n) sum += src[(i + r) * sx + j * sy]; if (i - r - 1 >= 0) sum -= src[(i - r - 1) * sx + j * sy]; if (i >= 0) out[i * sx + j * sy] = sum / (2 * r + 1); } }
      src = out;
    }
    return src;
  };
  const near = blur(a, 2), far = blur(a, 7), soft = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = ((h - 1 - y) * w + x) * 4; soft[o] = near[y * w + x]; soft[o + 1] = Math.min(255, far[y * w + x] * spread); soft[o + 3] = 255; }
  const tSoft = new THREE.DataTexture(soft, w, h); tSoft.magFilter = tSoft.minFilter = THREE.LinearFilter; tSoft.needsUpdate = true;
  const U = { tSoft: { value: tSoft }, uPen: { value: 0 }, uPulse: { value: 0 }, uFade: { value: 1 }, uLines: { value: lines.length }, uHalo: { value: new THREE.Color(...halo) }, tWhen: { value: ink.time }, tInk: { value: ink.alpha } };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.5, tall / 480), new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 v; uniform float uPen, uPulse, uFade, uLines; uniform vec3 uHalo; uniform sampler2D tWhen, tInk, tSoft;
      void main() {
        vec4 w = texture2D(tWhen, v); float when = (w.r * 65280. + w.g * 255.) / 65000.;
        float ink = texture2D(tInk, v).a * smoothstep(0., .012, uPen * 1.02 - when) * step(.0001, uPen);
        float fresh = 1. - smoothstep(0., .1, uPen * 1.02 - when);
        // the halo spreads along with the pen
        float along = uLines > 1.5 ? (smoothstep(.62, .36, v.y) + v.x) * .5 : v.x;
        vec2 g = texture2D(tSoft, v).rg; float halo = (g.x * .9 + g.y) * smoothstep(.0, .12, uPen * 1.25 - along);
        vec2 e = smoothstep(vec2(0.), vec2(.12, .2), v) * smoothstep(vec2(0.), vec2(.12, .2), 1. - v);
        vec3 c = mix(vec3(1., .66, .47), vec3(1., .9, .72), fresh) * ink * (.95 + .6 * fresh) + uHalo * halo * e.x * e.y * (.2 + .16 * uPulse);
        gl_FragColor = vec4(c * uFade, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.renderOrder = 9; mesh.visible = false;
  return { mesh, U };
}
