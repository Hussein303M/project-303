// Shader code shared by everything that grows.
import { HC, HS } from './heart.js';
const f = (n) => n.toFixed(4);
export const BOTANY = /* glsl */ `
precision highp float;
uniform float uT, uGather, uWind, uHeart, uStrip, uHole;
uniform vec3 uPulse;
const vec3 HC = vec3(${HC.map(f)});
uniform highp sampler2D tPlant, tPetal;
struct Plant { vec3 p; mat3 m; vec3 dir; float scale, t0, knit, b0, bloom, phase, base, extra; vec4 tint; }; // tint: its colour on the heart, and how far it has got there

mat3 arcFromUp(vec3 d) { // shortest rotation taking +y to d
  float k = 1. / max(1e-4, 1. + d.y);
  return mat3(1. - d.x*d.x*k, -d.x, -d.x*d.z*k,   d.x, d.y, d.z,   -d.x*d.z*k, -d.z, 1. - d.z*d.z*k);
}
// The living movement of the heart at a point on it: atria, ventricles and vessels each in turn.
vec3 throb(vec3 p) {
  vec3 h = (p - HC) / ${f(HS)};
  float low = 1. - smoothstep(.05, .55, h.y), high = smoothstep(.65, 1.15, h.y), mid = (1. - low) * (1. - high);
  float k = 1. - .105 * uPulse.y * low - .06 * uPulse.x * mid + .035 * uPulse.z * high + .02 * uPulse.x * low;
  float a = .13 * uPulse.y * low * clamp(.3 - h.y, 0., 1.2), c = cos(a), s = sin(a);
  h.xz = mat2(c, -s, s, c) * h.xz * k;
  h.y = mix(h.y, .25 + (h.y - .25) * (1. - .075 * uPulse.y), low) - .03 * uPulse.y * mid + .02 * uPulse.z * high;
  float r = length(h.xy) + 1e-4; h.xy *= sqrt(r*r + uHole*uHole) / r; // it opens from its centre, and lets us through
  return HC + h * ${f(HS)};
}
Plant getPlant(float id) {
  int r = int(id + .5);
  vec4 a = texelFetch(tPlant, ivec2(0, r), 0), b = texelFetch(tPlant, ivec2(1, r), 0), c = texelFetch(tPlant, ivec2(2, r), 0),
       d = texelFetch(tPlant, ivec2(3, r), 0), e = texelFetch(tPlant, ivec2(4, r), 0),
       hp = texelFetch(tPlant, ivec2(5, r), 0), hd = texelFetch(tPlant, ivec2(6, r), 0);
  Plant q;
  float lag = fract(e.z * 7.3) * .3, g = clamp((uGather - lag) / .7, 0., 1.);
  g = g*g*(3. - 2.*g);
  q.p = mix(a.xyz, b.xyz, g);
  q.p.y += sin(g * 3.1416) * .16;
  q.dir = normalize(mix(c.xyz, d.xyz, g) + uWind * .028 * vec3(sin(uT*.9 + e.z), 0., cos(uT*.7 + e.z*2.)));
  q.p += uWind * .012 * vec3(sin(uT*.8 + e.z), .5*sin(uT*1.1 + e.z*3.), cos(uT*.65 + e.z));
  q.scale = a.w; vec4 look = texelFetch(tPlant, ivec2(7, r), 0); q.extra = look.x; q.tint = vec4(look.yzw, 0.);
  if (uHeart > 0. || q.extra > .5) {
    // From bouquet to heart: every flower makes one slow turn round the others and takes its place.
    float h = q.extra > .5 ? 1. : clamp((uHeart - hd.w * .34) / .66, 0., 1.);
    h = h*h*h*(h*(h*6. - 15.) + 10.);
    float arc = sin(h * 3.1416), turn = h * 6.2832, tc = cos(turn), ts = sin(turn);
    vec3 P = mix(q.p, throb(hp.xyz), h), D = normalize(mix(q.dir, hd.xyz, h) + 1e-4);
    mat2 spin = mat2(tc, ts, -ts, tc);
    P.xz = spin * P.xz * (1. + arc * (.35 + .5 * hd.w)); D.xz = spin * D.xz;
    P.y += arc * (hd.w - .35) * .9;
    q.p = P; q.dir = D; q.tint.a = h;
    q.scale = mix(a.w, hp.w * (1. + .07 * uPulse.z - .03 * uPulse.y), h);
  }
  float s = sin(b.w), k = cos(b.w);
  q.m = arcFromUp(q.dir) * mat3(k, 0., -s,  0., 1., 0.,  s, 0., k);
  q.t0 = c.w; q.b0 = d.w; q.knit = e.x; q.bloom = e.y; q.phase = e.z; q.base = e.w;
  return q;
}

struct Petal { vec4 a, b, th, s, c0, c1, m; vec3 off; float glow; }; // m: notch, twist, start, duration
Petal getPetal(float id) {
  int n = int(id + .5), r = n % 2048, o = (n / 2048) * 8;
  Petal p;
  p.a = texelFetch(tPetal, ivec2(o + 0, r), 0); p.b = texelFetch(tPetal, ivec2(o + 1, r), 0); p.th = texelFetch(tPetal, ivec2(o + 2, r), 0);
  p.s = texelFetch(tPetal, ivec2(o + 3, r), 0); p.c0 = texelFetch(tPetal, ivec2(o + 4, r), 0); p.c1 = texelFetch(tPetal, ivec2(o + 5, r), 0);
  vec4 w = texelFetch(tPetal, ivec2(o + 6, r), 0), z = texelFetch(tPetal, ivec2(o + 7, r), 0);
  p.off = w.xyz; p.m = vec4(w.w, z.xyz); p.glow = z.w;
  return p;
}
// 0 = closed in the bud, 1 = open. Each kind of flower has its own order and pace.
float unfold(Plant q, Petal p) {
  float start = q.b0 + p.m.z * q.bloom, dur = q.bloom * p.m.w;
  if (p.c1.w > 1.5) { start = q.t0 + q.knit * .7; dur = 2.6; }
  float x = clamp((uT - start) / dur, 0., 1.);
  float e = x*x*x*(x*(x*6. - 15.) + 10.);
  return e + sin(x * 3.1416) * x * .07;
}
// How far the weaving has come on this petal.
float woven(Plant q, Petal p) {
  float late = p.c1.w > .5 ? .45 : 0.;
  return clamp(((uT - q.t0) / q.knit - late) / (1. - late), 0., 1.2);
}

// One petal: a rib that bends along its length, cupped across its width, ruffled at the rim.
vec3 petalLocal(Petal p, float open, float u, float v) {
  float th0 = mix(p.th.x, p.th.z, open), k = mix(p.th.y, p.th.w, open);
  if (abs(k) < .02) k = .02;
  float size = mix(p.s.w, 1., clamp(open, 0., 1.)), len = p.b.x * size, a = th0 + k * v;
  float r = p.b.z + len / k * (cos(th0) - cos(a)), y = p.b.w + len / k * (sin(a) - sin(th0));
  float taper = sqrt(max(0., 1. - pow(v, p.s.x))), prof = pow(max(v, 0.), .62) * taper + .1 * (1. - v);
  float x = u * p.b.y * size * prof * 1.12;
  u *= taper; // the rim's cuts and ruffles close up with it, so a tip never folds over itself
  float notch = p.s.y * .9 * (.5 + .5 * cos(u * 7. + p.a.w * 30.)) * u * u;
  notch += p.m.x * (exp(-u*u*14.) + .45 * (.5 + .5 * sin(u*11. + p.a.w*50.)));
  float Rc = mix(max(r, .05) * 1.12, p.s.z, clamp(open, 0., 1.)), ang = clamp(x / Rc, -2.3, 2.3);
  float side = Rc * sin(ang), lift = Rc * (1. - cos(ang));
  float seed = p.a.w * 40., rim = v * v;
  lift += p.s.y * mix(.35, 1., open) * rim * (sin(u*4.2 + seed) * .55 + sin(u*9.5 + seed*1.7 + v*5.) * .5 * abs(u) + sin(v*9. + seed) * .25) ;
  r += -cos(a) * lift - sin(a) * notch * rim; y += sin(a) * lift - cos(a) * notch * rim;
  float phi = p.a.y + p.m.y * (1. - open) * (.35 + v), c = cos(phi), s = sin(phi);
  return vec3(c * r - s * side, y, s * r + c * side) + p.off;
}
vec3 petalWorld(Plant q, Petal p, float open, float u, float v) {
  float keep = p.off.y < -.56 ? 1. - uStrip : 1.; // stem leaves go with the stems
  return q.p + q.m * (petalLocal(p, open, u, v) * q.scale * keep);
}
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
`;

// Warm key light with soft shadow, petals glowing as light passes through, a cool-rose rim.
export const LIGHT = /* glsl */ `
uniform highp sampler2D tShadow;
uniform mat4 uShadow;
uniform vec3 uEye;
uniform float uMirror, uShade, uGather, uHeart, uWake, uGold;
uniform vec3 uPulse;
const vec3 KEY = vec3(-.42, .5, .757);
float shade(vec3 P, vec3 N) {
  vec4 s = uShadow * vec4(P + N * .035, 1.);
  vec3 c = s.xyz * .5 + .5;
  if (c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1.) return 1.;
  float sum = 0.;
  float turn = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) * 6.283;
  for (int i = 0; i < 6; i++) {
    float a = turn + float(i) * 2.4, r = sqrt((float(i) + .5) / 6.) * .0062;
    sum += step(c.z - .0045, textureLod(tShadow, c.xy + r * vec2(cos(a), sin(a)), 0.).r);
  }
  return mix(1., sum / 6., uShade);
}
vec3 lit(vec3 P, vec3 N, vec3 base, float ao, float thin) {
  vec3 V = normalize(uEye - P);
  if (dot(N, V) < 0.) N = -N;
  float nl = dot(N, KEY), sh = shade(P, N), nv = max(dot(N, V), 0.);
  float deep = mix(1., smoothstep(.3, 1.45, distance(P, vec3(0., 1.95, 0.))), uGather * (1. - uHeart) * step(1.5, P.y) * .7);
  ao *= deep;
  vec3 warm = vec3(1.0, .93, .86) * 2.1;
  vec3 c = base * warm * max(0., (nl + .28) / 1.28) * mix(.22, 1., sh);
  c += base * sqrt(base) * warm * thin * max(0., -nl) * mix(.35, 1., sh) * .75;
  c += base * mix(vec3(.36, .25, .22), vec3(.56, .50, .55), N.y * .5 + .5);
  vec3 back = normalize(vec3(.75, .35, -.55));
  c += base * vec3(1., .72, .74) * pow(1. - nv, 2.) * max(0., dot(N, back) * .6 + .4) * .9;
  c += mix(base, vec3(1.), .4) * pow(1. - nv, 4.) * .12;
  c *= mix(.3, 1., ao);
  if (uMirror > .5) c *= mix(1., .55, smoothstep(0., 4.6, P.y));
  return c;
}
// Light on the bouquet, in the heart's manner: dark at the root, burning toward the tip, sinking into shadow on the right.
// When the bouquet is finished one wave of light climbs through it.
vec3 jewel(vec3 c, vec3 P, vec3 base, float tip) {
  float side = smoothstep(2.1, -1.1, P.x + P.z * -.35), front = uGold * 4.6 - (P.y - .4) + .1 * sin(P.x * 6. + P.z * 5.);
  float spark = exp(-abs(front) * 4.) * step(.001, uGold) * step(uGold, .999);
  return (c * (.03 + .46 * tip * tip * tip) + base * tip * tip * .07) * mix(.34, 1.1, side) + (base * 1.3 + vec3(.40, .10, .02)) * spark * tip * .6;
}
// Light on the heart. It hangs almost dark at first; then a wave of light runs down it, and after that every beat warms it a little.
vec3 heartLight(vec3 c, vec3 P, vec3 N, vec3 base, float tip, float on) {
  float y = (P.y - ${f(HC[1])}) / ${f(HS)};
  float front = uWake - (1.5 - y) + .08 * sin(P.x * 9. + P.z * 7.), awake = smoothstep(0., .5, front), spark = exp(-abs(front - .16) * 7.) * step(.001, uWake);
  vec3 dark = c * .07;
  float side = smoothstep(1., -.75, (P.x + P.z * -.35) / ${f(HS)}); // lit from the left, sinking into shadow on the right
  vec3 full = (c * (.16 + .62 * tip * tip) + base * tip * (.10 + .30 * uPulse.z)) * mix(.42, 1.08, side);
  vec3 h = mix(dark, full, awake) + (base * 1.6 + vec3(.5, .10, .02)) * spark * tip * .8;
  return mix(jewel(c, P, base, tip), h, on * on);
}`;
