import * as THREE from 'three';

/**
 * Surface detail, drawn once on the graphics chip when the scene is built. Nothing is
 * downloaded and no photograph is used: every texture here is original procedural work.
 * Sampling a prepared texture is cheaper than computing the pattern for every pixel, and
 * its smaller versions keep fine grain from shimmering in the distance.
 */

const VERT = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/** Lattice noise with a whole-number period, so tiles join without a seam. */
const NOISE = /* glsl */ `
precision highp float;
varying vec2 vUv;
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 h22(vec2 p) { float n = h21(p + 3.7); return vec2(n, h21(p + n * 31.0 + 17.1)); }
float vnoise(vec2 p, vec2 per) {
  vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  float a = h21(mod(i, per)); float b = h21(mod(i + vec2(1.0, 0.0), per));
  float c = h21(mod(i + vec2(0.0, 1.0), per)); float d = h21(mod(i + vec2(1.0), per));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float fbm(vec2 p, vec2 per) {
  float s = 0.0; float w = 0.5;
  for (int i = 0; i < 5; i++) { s += w * vnoise(p, per); p = p * 2.0 + 13.0; per *= 2.0; w *= 0.5; }
  return s / 0.96875;
}
// Distances to the nearest and second nearest cell centre.
vec2 worley(vec2 p, vec2 per) {
  vec2 i = floor(p); vec2 f = fract(p); float d1 = 9.0; float d2 = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(float(x), float(y));
    float d = length(o + 0.12 + 0.76 * h22(mod(i + o, per)) - f);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return vec2(d1, d2);
}`;

interface BakeOptions {
  repeat?: boolean;
  anisotropy?: number;
  mipmaps?: boolean;
  srgb?: boolean;
}

function bake(renderer: THREE.WebGLRenderer, w: number, h: number, fragment: string, o: BakeOptions = {}): THREE.Texture {
  const wrap = o.repeat === false ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  const mip = o.mipmaps ?? true;
  const target = new THREE.WebGLRenderTarget(w, h, {
    depthBuffer: false,
    generateMipmaps: mip,
    minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    wrapS: wrap,
    wrapT: wrap,
    anisotropy: o.anisotropy ?? 1,
    colorSpace: o.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace,
  });
  const material = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: NOISE + fragment, depthTest: false, depthWrite: false, toneMapped: false });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(quad);
  const before = renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  renderer.render(scene, new THREE.Camera());
  renderer.setRenderTarget(before);
  quad.geometry.dispose();
  material.dispose();
  return target.texture;
}

// ---- metal ------------------------------------------------------------------

/** r: soft cloudiness, g: fine grain, b: brushed lines (across u, long in v), a: hairline marks. */
const METAL = /* glsl */ `
float hairs(vec2 uv) {
  float s = 0.0;
  for (int i = 0; i < 26; i++) {
    vec2 k = vec2(float(i), 5.0);
    vec2 c = h22(k); float a = h21(k + 9.1) * 6.2832; float len = 0.06 + 0.2 * h21(k + 4.4);
    vec2 d = fract(uv - c + 0.5) - 0.5;
    vec2 t = vec2(cos(a), sin(a));
    float along = dot(d, t); float off = dot(d, vec2(-t.y, t.x)) + along * along * 0.4;
    s = max(s, (1.0 - smoothstep(0.0004, 0.0016, abs(off))) * (1.0 - smoothstep(len * 0.4, len, abs(along))) * (0.35 + 0.65 * h21(k + 2.0)));
  }
  return s;
}
void main() {
  vec2 p = vUv;
  float cloud = fbm(p * 5.0, vec2(5.0));
  cloud = smoothstep(0.25, 0.78, cloud);
  float grain = 0.5 * h21(floor(p * 512.0)) + 0.5 * vnoise(p * 200.0, vec2(200.0));
  float lines = 0.5 * vnoise(p * vec2(128.0, 2.0), vec2(128.0, 2.0)) + 0.3 * vnoise(p * vec2(256.0, 5.0) + 7.0, vec2(256.0, 5.0)) + 0.2 * vnoise(p * vec2(61.0, 3.0) + 3.0, vec2(61.0, 3.0));
  lines = clamp((lines - 0.5) * 1.9 + 0.5, 0.0, 1.0);
  gl_FragColor = vec4(cloud, grain, lines, hairs(p));
}`;

/** One tile of overlapping spots, 8 x 8. */
export const PERLAGE_TILE: [number, number] = [7.6, 6.08];
/** rg: direction of the grain as a doubled angle, b: relief shade, a: fine line. */
const PERLAGE = /* glsl */ `
void main() {
  vec2 pq = vec2(vUv.x * 8.0, vUv.y * 8.0 * 0.8);
  float row0 = floor(pq.y / 0.8);
  vec2 cl = vec2(0.5); vec2 cid = vec2(0.0); bool hit = false;
  for (int ri = 1; ri >= -1 && !hit; ri--) {
    float rr = row0 + float(ri);
    float sh = 0.5 * mod(rr, 2.0);
    float col0 = floor(pq.x - sh);
    for (int ci = 1; ci >= -1; ci--) {
      vec2 ctr = vec2(col0 + float(ci) + sh + 0.5, (rr + 0.5) * 0.8);
      if (length(pq - ctr) < 0.73) { cl = pq - ctr; cid = mod(vec2(col0 + float(ci), rr), 8.0); hit = true; break; }
    }
  }
  float r = length(cl);
  float a = atan(cl.x, -cl.y);
  // Towards the middle of a spot the tool only rubs, so the direction fades out.
  float m = smoothstep(0.02, 0.22, r);
  vec2 dir = vec2(cos(2.0 * a), sin(2.0 * a)) * m;
  float line = 0.6 * vnoise(vec2(r * 46.0 + cid.x * 7.0, a * 1.2 + cid.y * 5.0), vec2(4096.0)) + 0.4 * vnoise(vec2(r * 90.0, a * 2.0 + cid.x), vec2(4096.0));
  float rim = smoothstep(0.6, 0.7, r) - smoothstep(0.7, 0.73, r);
  float shade = 0.5 + 0.12 * (h21(cid + 2.3) - 0.5) - 0.2 * smoothstep(0.66, 0.73, r) + 0.13 * rim + 0.07 * cos(2.0 * a + 0.9) * m;
  gl_FragColor = vec4(dir * 0.5 + 0.5, shade, line);
}`;

// ---- leather ----------------------------------------------------------------

/** rg: slope, b: height (low in creases), a: uneven dye. One tile is 11 mm. */
const LEATHER = /* glsl */ `
float height(vec2 p) {
  vec2 w = p + 0.012 * vec2(fbm(p * 7.0, vec2(7.0)) - 0.5, fbm(p * 7.0 + 31.0, vec2(7.0)) - 0.5);
  vec2 a = worley(w * vec2(30.0, 26.0), vec2(30.0, 26.0));
  vec2 b = worley(w * vec2(71.0, 67.0) + 5.0, vec2(71.0, 67.0));
  float big = smoothstep(0.0, 0.34, a.y - a.x) * (1.0 - 0.3 * a.x);
  float small = smoothstep(0.0, 0.42, b.y - b.x);
  float mask = smoothstep(0.3, 0.7, fbm(p * 4.0 + 9.0, vec2(4.0)));
  float h = mix(0.62, 0.36, mask) * big + mix(0.18, 0.3, mask) * small;
  // Long soft wrinkles where the strap bends.
  float n = fbm(p * vec2(3.0, 9.0) + 3.0, vec2(3.0, 9.0));
  h -= 0.5 * pow(1.0 - abs(n * 2.0 - 1.0), 9.0);
  h += 0.1 * vnoise(p * 180.0, vec2(180.0));
  return h;
}
void main() {
  float e = 1.0 / 1024.0;
  float h = height(vUv);
  vec2 d = vec2(height(vUv + vec2(e, 0.0)) - h, height(vUv + vec2(0.0, e)) - h) / e;
  vec2 s = clamp(-d * 0.0125, -1.0, 1.0);
  float dye = fbm(vUv * 3.0 + 20.0, vec2(3.0));
  gl_FragColor = vec4(s * 0.5 + 0.5, clamp(h, 0.0, 1.0), dye);
}`;

// ---- dial -------------------------------------------------------------------

/** rg: slope, b: light left in the grooves, a: tooth of the painted surface. Covers the whole dial. */
const dialRelief = (radius: number, sub: readonly [number, number], subRadius: number) => /* glsl */ `
const float R = ${radius.toFixed(4)};
const vec2 SUB = vec2(${sub[0].toFixed(4)}, ${sub[1].toFixed(4)});
const float SR = ${subRadius.toFixed(4)};
const float PA = 0.66; // rib spacing, mm
const float PB = 0.30; // twist spacing, mm
float field(vec2 p) { return (1.0 - smoothstep(11.2, 11.28, length(p))) * smoothstep(SR + 0.62, SR + 0.7, length(p - SUB)); }
float ribs(vec2 p) {
  vec2 d = vec2(0.7071, 0.7071);
  float a = dot(p, vec2(-d.y, d.x)) / PA;
  float b = dot(p, d) / PB;
  float across = fract(a) - 0.5;
  float ridge = sqrt(max(0.0, 1.0 - 4.0 * across * across));
  // Strands lean across the rib like a twisted cord.
  float strand = 0.5 + 0.5 * cos(6.2832 * (b + across * 1.15 + 0.5 * floor(a)));
  return ridge * (0.6 + 0.4 * pow(strand, 0.7));
}
float height(vec2 p) {
  float f = field(p);
  float h = f * 0.11 * ribs(p);
  float rc = length(p); float rs = length(p - SUB);
  // Engraved line around the textured field, and a raised step around the small seconds.
  h -= 0.05 * (smoothstep(11.28, 11.36, rc) - smoothstep(11.52, 11.6, rc)) * smoothstep(SR + 0.5, SR + 0.6, rs);
  h += 0.05 * (smoothstep(SR + 0.1, SR + 0.2, rs) - smoothstep(SR + 0.42, SR + 0.55, rs));
  return h;
}
void main() {
  vec2 p = (vUv - 0.5) * 2.0 * R;
  float e = 2.0 * R / 2048.0;
  float h = height(p);
  vec2 s = -vec2(height(p + vec2(e, 0.0)) - height(p - vec2(e, 0.0)), height(p + vec2(0.0, e)) - height(p - vec2(0.0, e))) / (2.0 * e);
  float f = field(p);
  float groove = mix(1.0, smoothstep(0.0, 0.085, h), f);
  float tooth = 0.6 * vnoise(p * 17.0 + 400.0, vec2(8192.0)) + 0.4 * vnoise(p * 41.0 + 900.0, vec2(8192.0));
  gl_FragColor = vec4(clamp(s, -1.0, 1.0) * 0.5 + 0.5, groove, tooth);
}`;

// ---- backdrop ---------------------------------------------------------------

export const BACKDROP_ASPECT = 2.44;

/**
 * The set behind the watch: a dark room, warm lamplight from the left, cool light from a
 * window on the right, and an old wooden table far out of focus.
 */
const BACKDROP = /* glsl */ `
const float ASPECT = ${BACKDROP_ASPECT.toFixed(3)};
const float HORIZON = 0.335;
float boards(vec2 q) {
  // q.x runs along the boards, q.y counts them.
  float id = floor(q.y);
  float f = fract(q.y);
  float tone = 0.55 + 0.45 * h21(vec2(id, 3.0));
  float grain = fbm(vec2(q.x * 0.9 + id * 17.0, q.y * 9.0), vec2(4096.0));
  float streak = vnoise(vec2(q.x * 2.2 + id * 5.0, q.y * 34.0), vec2(4096.0));
  float gap = smoothstep(0.0, 0.07, f) * smoothstep(1.0, 0.93, f);
  return tone * (0.45 + 0.75 * grain) * (0.75 + 0.4 * streak) * mix(0.12, 1.0, gap);
}
vec3 table(vec2 uv) {
  float below = max(HORIZON - uv.y, 0.0005);
  float depth = 0.115 / (below + 0.035);
  vec2 q = vec2((uv.x - 0.42) * ASPECT * depth * 2.1, depth * 2.6);
  float w = boards(q);
  // Lamplight skims the surface from the left and dies away towards the right.
  float pool = exp(-pow((uv.x - 0.06) / 0.2, 2.0)) * 1.05 + exp(-pow((uv.x - 0.31) / 0.16, 2.0)) * 0.5;
  float sheen = pool * smoothstep(0.35, 0.95, w) * smoothstep(0.02, 0.2, below);
  vec3 wood = vec3(0.066, 0.0275, 0.0115) * w * (0.1 + 1.1 * pool);
  wood += vec3(0.40, 0.188, 0.076) * sheen * 0.62;
  wood += vec3(0.005, 0.008, 0.014) * w * smoothstep(0.45, 1.0, uv.x);
  return wood;
}
vec3 room(vec2 uv) {
  vec2 p = vec2(uv.x * ASPECT, uv.y);
  vec3 c = vec3(0.0030, 0.0036, 0.0050);
  float n = fbm(p * 1.6 + 3.0, vec2(4096.0));
  c += vec3(0.023, 0.0118, 0.0052) * exp(-dot((p - vec2(0.74, 0.62)) * vec2(1.55, 1.7), (p - vec2(0.74, 0.62)) * vec2(1.55, 1.7))) * (0.5 + 0.7 * n) * 0.62;
  c += vec3(0.115, 0.054, 0.021) * exp(-dot((p - vec2(0.98, 0.72)) * 3.4, (p - vec2(0.98, 0.72)) * 3.4)) * 0.5;
  c += vec3(0.0030, 0.0085, 0.0185) * exp(-dot((p - vec2(1.82, 0.7)) * vec2(1.2, 1.5), (p - vec2(1.82, 0.7)) * vec2(1.2, 1.5))) * (0.55 + 0.7 * n);
  return c;
}
vec3 lamps(vec2 uv) {
  // Distant lamps: pale discs, each a little brighter at its edge, as a lens draws them.
  vec2 p = vec2(uv.x * ASPECT, uv.y);
  vec3 c = vec3(0.0);
  for (int i = 0; i < 11; i++) {
    vec2 k = h22(vec2(float(i), 8.0));
    vec2 at = vec2(0.42 + k.x * 0.78, 0.5 + k.y * 0.44);
    float r = 0.028 + 0.042 * h21(vec2(float(i), 2.0));
    float d = length(p - at) / r;
    float disc = (1.0 - smoothstep(0.86, 1.06, d)) * (0.55 + 0.45 * smoothstep(0.3, 1.0, d));
    c += vec3(0.034, 0.0165, 0.006) * disc * (0.12 + 0.5 * h21(vec2(float(i), 6.0)));
  }
  return c;
}
vec3 scene(vec2 uv) {
  vec3 far = room(uv) + lamps(uv);
  return mix(table(uv), far, smoothstep(HORIZON - 0.035, HORIZON + 0.05, uv.y));
}
void main() {
  // Lens blur: an evenly filled disc, wider towards the far edge of the table.
  float below = max(HORIZON - vUv.y, 0.0);
  float radius = mix(0.03, 0.011, smoothstep(0.0, HORIZON, below));
  vec3 c = vec3(0.0);
  float spin = h21(gl_FragCoord.xy) * 6.2832;
  const int N = 72;
  for (int i = 0; i < N; i++) {
    float t = (float(i) + 0.5) / float(N);
    float a = float(i) * 2.39996 + spin * 0.35;
    c += scene(vUv + vec2(cos(a) / ASPECT, sin(a)) * sqrt(t) * radius);
  }
  c /= float(N);
  vec2 v = (vUv - vec2(0.45, 0.5)) * vec2(1.25, 1.35);
  c *= 1.0 - 0.62 * smoothstep(0.2, 0.95, length(v));
  // Dither in display space: dark gradients band easily.
  vec3 s = pow(c, vec3(1.0 / 2.2)) + (h21(gl_FragCoord.xy + 0.5) + h21(gl_FragCoord.yx + 9.5) - 1.0) / 255.0 * 1.6;
  gl_FragColor = vec4(pow(max(s, 0.0), vec3(2.2)), 1.0);
}`;

export interface Surfaces {
  metal: THREE.Texture;
  perlage: THREE.Texture;
  leather: THREE.Texture;
  dial: THREE.Texture;
}

export interface DialShape {
  radius: number;
  sub: readonly [number, number];
  subRadius: number;
}

export function buildSurfaces(renderer: THREE.WebGLRenderer, dial: DialShape): Surfaces {
  const max = renderer.capabilities.getMaxAnisotropy();
  return {
    metal: bake(renderer, 512, 512, METAL, { anisotropy: Math.min(4, max) }),
    perlage: bake(renderer, 1024, 1024, PERLAGE, { anisotropy: Math.min(4, max) }),
    leather: bake(renderer, 1024, 1024, LEATHER, { anisotropy: Math.min(8, max) }),
    dial: bake(renderer, 2048, 2048, dialRelief(dial.radius, dial.sub, dial.subRadius), { repeat: false, anisotropy: Math.min(8, max) }),
  };
}

export const buildBackdrop = (renderer: THREE.WebGLRenderer): THREE.Texture =>
  bake(renderer, 1708, 700, BACKDROP, { repeat: false, mipmaps: false, srgb: true });
