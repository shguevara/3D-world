import * as THREE from 'three';
import { PERLAGE_TILE, type Surfaces } from './surfaces';

/**
 * Physically based metals with watchmaking finishes.
 *
 * Each finish decides, per pixel and in object space, which way the grain runs. The grain
 * itself comes from the prepared textures in surfaces.ts. Colours and finishes are artistic
 * choices, not a statement about the materials of the actual calibre.
 */

export type Finish = 'plain' | 'circular' | 'sunray' | 'linear' | 'lug' | 'satin' | 'stripes' | 'perlage' | 'snail' | 'blued' | 'guilloche' | 'leather';

/**
 * A finish sets: gT, the direction of the grain on faces; gUV, where to read the brushed
 * lines (across the grain, along the grain); gX and gY, the screen derivatives of gUV, given
 * explicitly so that angles do not leave a seam where they wrap round.
 */
const POLAR = /* glsl */ `
  vec2 gp = vObj.xy; float fr = max(length(gp), 1e-3);
  vec2 pX = dFdx(gp); vec2 pY = dFdy(gp);
  float an = atan(gp.y, gp.x) / 6.28318;
  float anX = (gp.x * pX.y - gp.y * pX.x) / (fr * fr * 6.28318);
  float anY = (gp.x * pY.y - gp.y * pY.x) / (fr * fr * 6.28318);
  float frX = dot(gp, pX) / fr; float frY = dot(gp, pY) / fr;`;

const FINISH_GLSL: Record<Exclude<Finish, 'plain'>, string> = {
  circular: /* glsl */ `${POLAR}
    gT = vec3(-gp.y, gp.x, 0.0) / fr;
    float k = uFin.x / 128.0;
    gUV = vec2(fr * k, an * 2.0); gX = vec2(frX * k, anX * 2.0); gY = vec2(frY * k, anY * 2.0);`,
  snail: /* glsl */ `${POLAR}
    gT = vec3(-gp.y, gp.x, 0.0) / fr;
    float k = uFin.x / 128.0;
    gUV = vec2(fr * k, an * 2.0); gX = vec2(frX * k, anX * 2.0); gY = vec2(frY * k, anY * 2.0);
    // Regular turned grooves, like a gramophone record.
    float gr = fr / 0.17;
    fTilt = vec3(gp / fr, 0.0) * cos(gr * 6.28318) * 0.2 * clamp(1.5 - fwidth(gr) * 2.4, 0.0, 1.0);`,
  sunray: /* glsl */ `${POLAR}
    gT = vec3(gp, 0.0) / fr;
    float k = floor(uFin.x / 3.0 + 0.5);
    gUV = vec2(an * k, fr * 0.035); gX = vec2(anX * k, frX * 0.035); gY = vec2(anY * k, frY * 0.035);`,
  linear: /* glsl */ `
    vec2 gd = vec2(cos(uFin.w), sin(uFin.w));
    gT = vec3(gd, 0.0);
    vec2 gq = vec2(dot(vObj.xy, vec2(-gd.y, gd.x)), dot(vObj.xy, gd)) * vec2(uFin.x / 128.0, 0.05);
    gUV = gq; gX = dFdx(gq); gY = dFdy(gq);`,
  lug: /* glsl */ `
    // Brushed lengthwise, and the brushing follows the top as it curves down towards the strap.
    float slope = smoothstep(0.3, 0.5, vObjN.z);
    gT = normalize(vec3(0.0, vObjN.z, -vObjN.y) + vec3(0.0, 1e-4, 0.0));
    vec2 gq = vObj.xy * vec2(uFin.x / 128.0, 0.05);
    gUV = gq; gX = dFdx(gq); gY = dFdy(gq);
    fFace = slope;`,
  satin: /* glsl */ `
    // Brushed round the case: the grain follows the wall, and circles on faces.
    ${POLAR}
    gT = vec3(-gp.y, gp.x, 0.0) / fr;
    float k = uFin.x / 128.0;
    float across = vObj.z + fr; vec2 acr = vec2(dFdx(vObj.z) + frX, dFdy(vObj.z) + frY);
    gUV = vec2(across * k, an * 6.0); gX = vec2(acr.x * k, anX * 6.0); gY = vec2(acr.y * k, anY * 6.0);
    fFace = 1.0;`,
  stripes: /* glsl */ `
    // Geneva stripes on the movement side; the hidden side is only circular-grained.
    vec2 sd = vec2(cos(uFin.w), sin(uFin.w));
    float back = step(vObjN.z, 0.0);
    float sx = dot(vObj.xy, sd) / 1.9;
    float sf = (fract(sx) - 0.5) * clamp(1.3 - fwidth(sx) * 2.0, 0.0, 1.0) * back;
    // Each stripe is cut by a turning wheel, so its fine arcs lean from one edge to the other.
    gT = normalize(vec3(-sd.y, sd.x, 0.0) + vec3(sd, 0.0) * sf * 1.5);
    vec2 gq = vec2(dot(vObj.xy, sd) * uFin.x / 128.0 + sf * sf * 0.1, dot(vObj.xy, vec2(-sd.y, sd.x)) * 0.05);
    vec2 gb = vec2(dot(vObj.xy, sd), dot(vObj.xy, vec2(-sd.y, sd.x))) * vec2(uFin.x / 128.0, 0.05);
    gUV = gq; gX = dFdx(gb); gY = dFdy(gb);
    fTilt = vec3(sd, 0.0) * (sf * 0.3 + sign(sf) * smoothstep(0.44, 0.5, abs(sf)) * 0.16);`,
  perlage: /* glsl */ `
    vec4 pl = texture2D(uTex, vObj.xy / vec2(${PERLAGE_TILE[0].toFixed(3)}, ${PERLAGE_TILE[1].toFixed(3)}));
    vec2 d2 = pl.rg * 2.0 - 1.0;
    float dl = length(d2);
    vec2 d1 = d2 / max(dl, 1e-3);
    gT = vec3(sqrt(max(0.0, 0.5 + 0.5 * d1.x)), (d1.y < 0.0 ? -1.0 : 1.0) * sqrt(max(0.0, 0.5 - 0.5 * d1.x)), 0.0);
    aniso *= smoothstep(0.15, 0.8, dl);
    fLine = (pl.a - 0.5) * 1.3;
    diffuseColor.rgb *= 1.0 + (pl.b - 0.5) * 1.05 * fFace;`,
  blued: /* glsl */ `
    // Heat-blued steel: the oxide film looks violet-black at a glance and vivid when it faces the light.
    gT = vec3(0.0, 1.0, 0.0);
    vec2 gq = vObj.xy * vec2(uFin.x / 128.0, 0.04);
    gUV = gq; gX = dFdx(gq); gY = dFdy(gq);
    float nv = clamp(dot(normal, fV), 0.0, 1.0);
    diffuseColor.rgb *= mix(vec3(0.75, 0.32, 0.5), vec3(0.95, 1.12, 1.12), smoothstep(0.25, 0.95, nv));`,
  guilloche: /* glsl */ `
    vec4 dl = texture2D(uTex, vObj.xy / (2.0 * uFin.w) + 0.5);
    fTilt = vec3(dl.rg * 2.0 - 1.0, 0.0) * 1.15 + vec3((dl.a - 0.5) * 0.05);
    roughnessFactor *= 0.82 + 0.36 * dl.a;
    // Less light reaches the grooves, and what does has bounced off the warm paint.
    vec3 cav = mix(vec3(0.4, 0.325, 0.245), vec3(1.0), dl.b);
    diffuseColor.rgb *= mix(vec3(1.0), cav, fFace) * (0.965 + 0.07 * dl.a);`,
  leather: '',
};

const FRAG_COMMON = /* glsl */ `
varying vec3 vObj;
varying vec3 vObjN;
uniform vec4 uFin; // grain lines per mm, grain strength, anisotropy, angle (or radius)
uniform float uEdge;
uniform float uWear;
uniform float uFade;
uniform vec4 uFall; // centre and size of the pool of light in view space, strength
uniform sampler2D uMetal;
uniform sampler2D uTex;
uniform mat3 normalMatrix;`;

/** Ordered-noise dissolve: layers can appear and leave without blending or recompiling. */
const DISSOLVE = /* glsl */ `
  if (uFade < 0.999 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) >= uFade) discard;`;

/** A true orthographic view would shade every flat face one uniform tone, so the shading
 *  (only) uses the view direction of a macro lens 15 mm away. */
const VIEW = /* glsl */ `
  vec3 fV = isOrthographic ? normalize(vec3(vViewPosition.xy, 15.0)) : normalize(vViewPosition);
  if (isOrthographic) normal = normalize(normal + vec3(fV.xy * 0.42, 0.0));`;

/** Handling marks: cloudy patches and a few hairlines. Kept faint, they stop metal looking like plastic. */
const WEAR = /* glsl */ `
  {
    vec2 wp = vObj.xy * 0.052 + vObj.z * vec2(0.071, 0.043);
    vec4 wr = texture2D(uMetal, wp);
    vec4 wf = texture2D(uMetal, wp * 5.3 + 0.37);
    roughnessFactor = clamp(roughnessFactor * (1.0 + uWear * (wr.r * 1.1 - 0.42)) + uWear * (wf.a * 0.16 + (wf.g - 0.5) * 0.05), 0.045, 1.0);
    normal = normalize(normal + normalMatrix * vec3((wf.g - 0.5) * 0.03 + wf.a * 0.05, (wf.b - 0.5) * 0.012 - wf.a * 0.04, 0.0) * uWear);
  }`;

/** The lamp lights the scene unevenly, as a real one would: brightest at the upper left. */
const FALLOFF = /* glsl */ `
  outgoingLight *= mix(1.0, mix(1.14, 0.6, smoothstep(0.1, 1.75, length((-vViewPosition.xy - uFall.xy) / uFall.z - vec2(-0.5, 0.42)))), uFall.w);
  #include <opaque_fragment>`;

export interface FinishParams {
  finish?: Finish;
  /** Grain lines per millimetre. */
  freq?: number;
  strength?: number;
  anisotropy?: number;
  angle?: number;
  /** Roughness of chamfers and walls (surfaces not facing the dial axis). */
  edgeRoughness?: number;
  /** Amount of handling marks, 0 to 1. */
  wear?: number;
}

export interface MetalParams extends FinishParams {
  color: THREE.ColorRepresentation;
  roughness: number;
  metalness?: number;
  map?: THREE.Texture;
  emissive?: THREE.ColorRepresentation;
  emissiveIntensity?: number;
  side?: THREE.Side;
  env?: number;
}

export type WatchMaterial = THREE.MeshStandardMaterial;

/** Shared by every material so reflections follow the studio, which is fixed to the viewer. */
export const studioRotation = new THREE.Euler();
/** Shared pool of light; see FALLOFF. */
export const lightPool = new THREE.Vector4(0, 0, 26, 1);
let envTexture: THREE.Texture | null = null;
let surfaces: Surfaces | null = null;
const registry = new Set<WatchMaterial>();

/** Call before building a scene. Forgets the materials of any previous one. */
export function setEnvironment(tex: THREE.Texture, s: Surfaces): void {
  envTexture = tex;
  surfaces = s;
  registry.clear();
}

export const allMaterials = (): Iterable<WatchMaterial> => registry;

export function metal(p: MetalParams): WatchMaterial {
  const m = new THREE.MeshStandardMaterial({
    color: p.color,
    roughness: p.roughness,
    metalness: p.metalness ?? 1,
    map: p.map ?? null,
    emissive: p.emissive ?? 0x000000,
    emissiveIntensity: p.emissiveIntensity ?? 1,
    side: p.side ?? THREE.FrontSide,
  });
  m.envMapIntensity = p.env ?? 1;
  m.envMap = envTexture;
  // Same Euler instance everywhere: rotating the studio is one write.
  (m as { envMapRotation: THREE.Euler }).envMapRotation = studioRotation;
  m.userData.baseColor = m.color.clone();
  m.userData.baseEnv = m.envMapIntensity;
  m.userData.baseEmissive = m.emissive.clone();
  m.userData.baseEmissiveIntensity = m.emissiveIntensity;
  applyFinish(m, p);
  registry.add(m);
  return m;
}

const TEXTURE_OF: Partial<Record<Finish, keyof Surfaces>> = { perlage: 'perlage', guilloche: 'dial', leather: 'leather' };

function applyFinish(m: WatchMaterial, p: FinishParams): void {
  const finish = p.finish ?? 'plain';
  const own = TEXTURE_OF[finish];
  const uniforms = {
    uFade: { value: 1 },
    uFin: { value: new THREE.Vector4(p.freq ?? 9, p.strength ?? 0.12, p.anisotropy ?? 0.55, p.angle ?? 0) },
    uEdge: { value: p.edgeRoughness ?? 0.16 },
    uWear: { value: p.wear ?? 0.6 },
    uFall: { value: lightPool },
    uMetal: { value: surfaces!.metal },
    uTex: { value: own ? surfaces![own] : surfaces!.metal },
  };
  m.userData.fade = uniforms.uFade;
  m.customProgramCacheKey = () => `finish-${finish}`;
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vObj;\nvarying vec3 vObjN;${finish === 'leather' ? '\nvarying vec2 vHide;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvObj = position;\nvObjN = normal;${finish === 'leather' ? '\nvHide = uv;' : ''}`);
    const surface =
      finish === 'plain'
        ? `{ ${VIEW} }\n${WEAR}`
        : finish === 'leather'
          ? LEATHER_GLSL
          : /* glsl */ `
        {
          ${VIEW}
          float fFace = smoothstep(0.86, 0.985, abs(vObjN.z));
          vec3 fTilt = vec3(0.0); vec3 gT = vec3(0.0);
          vec2 gUV = vec2(0.0); vec2 gX = vec2(0.0); vec2 gY = vec2(0.0);
          float aniso = uFin.z; float fLine = 0.0;
          ${FINISH_GLSL[finish]}
          ${finish === 'guilloche' || finish === 'perlage' ? '' : 'fLine = (textureGrad(uMetal, gUV, gX, gY).b - 0.5) + 0.6 * (textureGrad(uMetal, gUV * vec2(3.0, 1.0) + 0.31, gX * vec2(3.0, 1.0), gY * vec2(3.0, 1.0)).b - 0.5);'}
          vec3 gB = ${finish === 'lug' ? 'vec3(1.0, 0.0, 0.0)' : 'vec3(-gT.y, gT.x, 0.0)'};
          vec3 fN = normalize(normal + normalMatrix * (fTilt + gB * fLine * uFin.y) * fFace);
          if (dot(gT, gT) > 0.5) {
            // Anisotropic look: bend the normal towards the view, across the grain only.
            vec3 gv = normalize(normalMatrix * gT);
            vec3 bent = normalize(cross(cross(gv, fV), gv));
            fN = normalize(mix(fN, normalize(bent + (fN - normal) * 0.9), aniso * fFace));
          }
          normal = fN;
          roughnessFactor = mix(uEdge, roughnessFactor * (1.0 + fLine * 0.35), fFace);
        }
        ${finish === 'guilloche' || finish === 'snail' ? '' : WEAR}`;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_COMMON}${finish === 'leather' ? '\nvarying vec2 vHide;' : ''}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${DISSOLVE}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${surface}`)
      // Printed ink is matt: without this the lacquer's sheen turns black numerals grey.
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>${finish === 'guilloche' || finish === 'snail' ? '\nfloat print = smoothstep(0.02, 0.35, diffuseColor.r); material.specularColor *= mix(0.15, 1.0, print); material.specularColorBlended *= mix(0.15, 1.0, print);' : ''}`)
      .replace('#include <opaque_fragment>', finish === 'leather' ? `outgoingLight *= hideLight;\n${FALLOFF}` : FALLOFF);
  };
}

/**
 * Full-grain leather. Creases hold darker dye and scatter light, the raised grain is a little
 * polished. The strap also loses the light as it curves away behind the watch.
 */
const LEATHER_GLSL = /* glsl */ `
  float hideLight = mix(1.0, 0.3, smoothstep(5.0, 36.0, -vObj.z));
  {
    vec4 hd = texture2D(uTex, vHide);
    vec2 sl = (hd.rg * 2.0 - 1.0) * uFin.y;
    // Frame from the surface itself: across the strap, then along it.
    vec3 tx = normalize(dFdx(-vViewPosition) * dFdy(vHide.y) - dFdy(-vViewPosition) * dFdx(vHide.y));
    vec3 ty = normalize(dFdy(-vViewPosition) * dFdx(vHide.x) - dFdx(-vViewPosition) * dFdy(vHide.x));
    float flip = sign(dFdx(vHide.x) * dFdy(vHide.y) - dFdy(vHide.x) * dFdx(vHide.y));
    normal = normalize(normal + (tx * sl.x + ty * sl.y) * flip);
    diffuseColor.rgb *= mix(0.42, 1.1, smoothstep(0.05, 0.75, hd.b)) * mix(vec3(0.86, 0.82, 0.8), vec3(1.12, 1.14, 1.16), hd.a);
    roughnessFactor = clamp(mix(0.74, uEdge, smoothstep(0.2, 0.85, hd.b)) + (hd.a - 0.5) * 0.16, 0.2, 1.0);
  }`;

// ---- palette ----------------------------------------------------------------

/** Factories, not shared instances: each component owns its materials so it can be lit or dimmed alone. */
export const M = {
  brass: () => metal({ color: 0xd29a45, roughness: 0.29, finish: 'circular', freq: 8, strength: 0.2, anisotropy: 0.55, edgeRoughness: 0.15, wear: 0.5 }),
  brassSun: () => metal({ color: 0xd59f4c, roughness: 0.27, finish: 'sunray', freq: 9, strength: 0.1, anisotropy: 0.62, edgeRoughness: 0.14, wear: 0.5 }),
  gold: () => metal({ color: 0xe2ae59, roughness: 0.2, wear: 0.4 }),
  steel: () => metal({ color: 0xb9bec6, roughness: 0.25, finish: 'circular', freq: 9, strength: 0.14, anisotropy: 0.5, edgeRoughness: 0.11 }),
  steelSun: () => metal({ color: 0xc0c5cc, roughness: 0.24, finish: 'sunray', freq: 10, strength: 0.11, anisotropy: 0.66, edgeRoughness: 0.1 }),
  steelLinear: (angle = 0) => metal({ color: 0xbcc0c7, roughness: 0.28, finish: 'linear', freq: 10, strength: 0.17, anisotropy: 0.5, angle, edgeRoughness: 0.1 }),
  polished: () => metal({ color: 0xc9ccd2, roughness: 0.1 }),
  bridge: (angle = 0.6) => metal({ color: 0x9aa1aa, roughness: 0.3, finish: 'stripes', freq: 9, strength: 0.1, anisotropy: 0.5, angle, edgeRoughness: 0.1, env: 1.1, wear: 0.4 }),
  plate: () => metal({ color: 0x8a9099, roughness: 0.34, finish: 'perlage', freq: 13, strength: 0.09, anisotropy: 0.13, edgeRoughness: 0.2, wear: 0.4 }),
  /** Hands: the same blue with a softer sheen, so both halves of a faceted hand stay dark against the dial. */
  handBlue: () => metal({ color: 0x0d2c50, roughness: 0.6, finish: 'blued', freq: 10, strength: 0.05, anisotropy: 0.1, edgeRoughness: 0.5, env: 0.5, emissive: 0x0a2f55, emissiveIntensity: 0.4, wear: 0.2 }),
  blued: () => metal({ color: 0x103459, roughness: 0.3, finish: 'blued', freq: 10, strength: 0.015, anisotropy: 0.15, edgeRoughness: 0.22, env: 0.5, emissive: 0x0a2f55, emissiveIntensity: 0.42, wear: 0.35 }),
  ruby: () => metal({ color: 0xa80f30, roughness: 0.06, metalness: 0.1, emissive: 0x8a0c28, emissiveIntensity: 0.3, env: 1.3, wear: 0 }),
  dark: () => metal({ color: 0x15181d, roughness: 0.6, metalness: 0.6 }),
};
