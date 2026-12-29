// The painted sky behind everything: a small WebGL shader whose colours glide
// from chapter to chapter, so the whole journey happens under one sky.
import { tick, reduced, ease, clamp, lerp } from './kit.js';

export const SKIES = {
  void: { top: '#05050c', mid: '#0a0a18', low: '#12101f', glow: '#3b3260', at: [0.5, 0.42], size: 2.6, power: 0.35, cloud: 0.12 },
  night: { top: '#070816', mid: '#0f1128', low: '#1b1a38', glow: '#5b4f8c', at: [0.5, 0.3], size: 2.4, power: 0.35, cloud: 0.2 },
  moonrise: { top: '#191b45', mid: '#55498a', low: '#d9a3b4', glow: '#fbe3d0', at: [0.5, 0.74], size: 2.6, power: 0.55, cloud: 0.5 },
  noir: { top: '#07080f', mid: '#0c0f1d', low: '#121528', glow: '#d8a98f', at: [0.5, 1.05], size: 1.7, power: 0.42, cloud: 0.06 },
  chapel: { top: '#b9a6d6', mid: '#e9c3cb', low: '#fbeedd', glow: '#fff6e6', at: [0.5, 0.55], size: 2.2, power: 0.45, cloud: 0.35 },
  garden: { top: '#10123a', mid: '#3c3578', low: '#a884b4', glow: '#f3c9cf', at: [0.7, 0.36], size: 2.2, power: 0.5, cloud: 0.55 },
  water: { top: '#080a1c', mid: '#14173a', low: '#3a3260', glow: '#c98f8a', at: [0.5, 0.44], size: 3.2, power: 0.3, cloud: 0.25 },
  letter: { top: '#04040b', mid: '#090a1b', low: '#121029', glow: '#4a3d72', at: [0.5, 0.5], size: 2.0, power: 0.32, cloud: 0.28 },
  hers: { top: '#0a0a20', mid: '#1d1a42', low: '#4a3a66', glow: '#e8b7b4', at: [0.5, 0.52], size: 2.6, power: 0.42, cloud: 0.35 },
};

const FRAG = `precision highp float;
uniform vec2 res; uniform float t, size, power, cloud; uniform vec2 at;
uniform vec3 top, mid, low, glow;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03+17.; a*=.5; } return s; }
void main(){
  vec2 uv=gl_FragCoord.xy/res; float asp=res.x/res.y;
  vec2 p=vec2(uv.x*max(asp,.75),uv.y);
  vec3 c=mix(low,mid,smoothstep(0.,.55,uv.y)); c=mix(c,top,smoothstep(.4,1.,uv.y));
  vec2 q=vec2(fbm(p*1.7+t*.012),fbm(p*1.7+vec2(4.,t*.016)));
  float n=fbm(vec2(p.x*1.4,p.y*2.6)+q*1.5+t*.008);
  float veil=smoothstep(.42,.86,n);
  c=mix(c,mix(glow,mid,.45),veil*cloud*.55);
  c*=1.-cloud*.22*smoothstep(.5,.2,n);
  vec2 d=(uv-at)*vec2(min(asp,1.5)*1.1,1.);
  c+=glow*power*exp(-dot(d,d)*size*4.)*(.86+.14*n);
  c*=1.-.22*dot(uv-.5,uv-.5)*2.;
  c+=(hash(gl_FragCoord.xy+fract(t))-.5)/170.;
  gl_FragColor=vec4(c,1.); }`;

const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
const unpack = (s) => ({ ...s, top: hex(s.top), mid: hex(s.mid), low: hex(s.low), glow: hex(s.glow) });
const blend = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) =>
  [k, Array.isArray(a[k]) ? a[k].map((v, i) => lerp(v, b[k][i], t)) : lerp(a[k], b[k], t)]));

export function createSky(canvas) {
  let now = unpack(SKIES.void), from = now, to = now, p = 1, dur = 1;
  const api = {
    go(name, seconds = 3) { from = now; to = unpack(SKIES[name]); p = 0; dur = seconds; },
    // Somewhere between two skies, driven directly (used by the moon).
    mix(a, b, t) { now = from = to = blend(unpack(SKIES[a]), unpack(SKIES[b]), t); p = 1; },
  };
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  let U = null;
  function build() {
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }'], [gl.FRAGMENT_SHADER, FRAG]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    return Object.fromEntries(['res', 't', 'size', 'power', 'cloud', 'at', 'top', 'mid', 'low', 'glow'].map((n) => [n, gl.getUniformLocation(prog, n)]));
  }
  if (gl) {
    U = build();
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); U = null; });
    canvas.addEventListener('webglcontextrestored', () => { U = build(); size(); });
  }
  const css = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join()})`;
  function size() {
    // Clouds are soft, so a third of the resolution is plenty and stays cool on a phone.
    canvas.width = Math.max(160, Math.round(innerWidth / 2.4));
    canvas.height = Math.max(160, Math.round(innerHeight / 2.4));
    gl?.viewport(0, 0, canvas.width, canvas.height);
  }
  size();
  addEventListener('resize', size);
  let skip = false;
  tick((dt, t) => {
    if (p < 1) { p = clamp(p + dt / dur); now = blend(from, to, ease(p)); }
    if ((skip = !skip)) return; // 30fps is enough for clouds
    if (!U) { canvas.style.background = `linear-gradient(${css(now.top)},${css(now.mid)} 50%,${css(now.low)})`; return; }
    gl.uniform2f(U.res, canvas.width, canvas.height);
    gl.uniform1f(U.t, reduced ? 20 : t + 20);
    for (const k of ['size', 'power', 'cloud']) gl.uniform1f(U[k], now[k]);
    gl.uniform2fv(U.at, now.at);
    for (const k of ['top', 'mid', 'low', 'glow']) gl.uniform3fv(U[k], now[k]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  });
  return api;
}
