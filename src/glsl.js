// Shader code shared by everything that grows.
export const BOTANY = /* glsl */ `
precision highp float;
uniform float uT, uGather, uWind;
uniform highp sampler2D tPlant, tPetal;
struct Plant { vec3 p; mat3 m; vec3 dir; float scale, t0, knit, b0, bloom, phase, base; };

mat3 arcFromUp(vec3 d) { // shortest rotation taking +y to d
  float k = 1. / (1. + d.y);
  return mat3(1. - d.x*d.x*k, -d.x, -d.x*d.z*k,   d.x, d.y, d.z,   -d.x*d.z*k, -d.z, 1. - d.z*d.z*k);
}
Plant getPlant(float id) {
  int r = int(id + .5);
  vec4 a = texelFetch(tPlant, ivec2(0, r), 0), b = texelFetch(tPlant, ivec2(1, r), 0), c = texelFetch(tPlant, ivec2(2, r), 0),
       d = texelFetch(tPlant, ivec2(3, r), 0), e = texelFetch(tPlant, ivec2(4, r), 0);
  Plant q;
  float lag = fract(e.z * 7.3) * .3, g = clamp((uGather - lag) / .7, 0., 1.);
  g = g*g*(3. - 2.*g);
  q.p = mix(a.xyz, b.xyz, g);
  q.p.y += sin(g * 3.1416) * .16;
  q.dir = normalize(mix(c.xyz, d.xyz, g) + uWind * .028 * vec3(sin(uT*.9 + e.z), 0., cos(uT*.7 + e.z*2.)));
  q.p += uWind * .012 * vec3(sin(uT*.8 + e.z), .5*sin(uT*1.1 + e.z*3.), cos(uT*.65 + e.z));
  float s = sin(b.w), k = cos(b.w);
  q.m = arcFromUp(q.dir) * mat3(k, 0., -s,  0., 1., 0.,  s, 0., k);
  q.scale = a.w; q.t0 = c.w; q.b0 = d.w; q.knit = e.x; q.bloom = e.y; q.phase = e.z; q.base = e.w;
  return q;
}

struct Petal { vec4 a, b, th, s, c0, c1, m; vec3 off; }; // m: notch, twist, start, duration
Petal getPetal(float id) {
  int r = int(id + .5);
  Petal p;
  p.a = texelFetch(tPetal, ivec2(0, r), 0); p.b = texelFetch(tPetal, ivec2(1, r), 0); p.th = texelFetch(tPetal, ivec2(2, r), 0);
  p.s = texelFetch(tPetal, ivec2(3, r), 0); p.c0 = texelFetch(tPetal, ivec2(4, r), 0); p.c1 = texelFetch(tPetal, ivec2(5, r), 0);
  vec4 o = texelFetch(tPetal, ivec2(6, r), 0), z = texelFetch(tPetal, ivec2(7, r), 0);
  p.off = o.xyz; p.m = vec4(o.w, z.xyz);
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
vec3 petalWorld(Plant q, Petal p, float open, float u, float v) { return q.p + q.m * (petalLocal(p, open, u, v) * q.scale); }
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
`;

// Warm key light with soft shadow, petals glowing as light passes through, a cool-rose rim.
export const LIGHT = /* glsl */ `
uniform highp sampler2D tShadow;
uniform mat4 uShadow;
uniform vec3 uEye;
uniform float uMirror, uShade, uGather;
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
  float deep = mix(1., smoothstep(.3, 1.45, distance(P, vec3(0., 1.95, 0.))), uGather * step(1.5, P.y) * .7);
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
}`;
