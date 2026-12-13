import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { arc, polar, TAU, type V2 } from '../geometry/vec';

/** Original procedural geometry helpers. All shapes are built in millimetres, axis along z. */

const CREASE = THREE.MathUtils.degToRad(32);

const toShape = (pts: readonly V2[]) => new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));

export interface ExtrudeOptions {
  holes?: readonly (readonly V2[])[];
  bevel?: number;
  bevelSegments?: number;
}

/** Extrude an outline between z0 and z1 with a polished chamfer that stays inside the outline. */
export function slab(outline: readonly V2[], z0: number, z1: number, opts: ExtrudeOptions = {}): THREE.BufferGeometry {
  const shape = toShape(outline);
  for (const h of opts.holes ?? []) shape.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(p[0], p[1]))));
  const lo = Math.min(z0, z1);
  const depth = Math.abs(z1 - z0);
  const bevel = Math.min(opts.bevel ?? 0, depth * 0.45);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: opts.bevelSegments ?? 1,
    curveSegments: 1,
  });
  geo.translate(0, 0, lo + bevel);
  geo.deleteAttribute('uv');
  const creased = toCreasedNormals(geo, CREASE);
  geo.dispose();
  return creased;
}

/**
 * Surface of revolution about z from a profile of [radius, z]. Adjacent segments are
 * smoothed only when they meet at a shallow angle, so machined edges stay crisp.
 */
export function turned(profile: readonly V2[], segments = 96, smoothDeg = 28): THREE.BufferGeometry {
  const n = profile.length - 1;
  const segN: V2[] = [];
  for (let i = 0; i < n; i++) {
    const a = profile[i]!;
    const b = profile[i + 1]!;
    const dr = b[0] - a[0];
    const dz = b[1] - a[1];
    const l = Math.hypot(dr, dz) || 1;
    segN.push([dz / l, -dr / l]);
  }
  const limit = Math.cos(THREE.MathUtils.degToRad(smoothDeg));
  const blend = (i: number, j: number): V2 => {
    const a = segN[i]!;
    const b = segN[j];
    if (!b || a[0] * b[0] + a[1] * b[1] < limit) return a;
    const x = a[0] + b[0];
    const y = a[1] + b[1];
    const l = Math.hypot(x, y) || 1;
    return [x / l, y / l];
  };
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = profile[i]!;
    const b = profile[i + 1]!;
    if (a[0] === b[0] && a[1] === b[1]) continue;
    const na = blend(i, i - 1);
    const nb = blend(i, i + 1);
    const base = pos.length / 3;
    for (let k = 0; k <= segments; k++) {
      const t = (k / segments) * TAU;
      const c = Math.cos(t);
      const s = Math.sin(t);
      pos.push(a[0] * c, a[0] * s, a[1], b[0] * c, b[0] * s, b[1]);
      nor.push(na[0] * c, na[0] * s, na[1], nb[0] * c, nb[0] * s, nb[1]);
      if (k < segments) {
        const q = base + k * 2;
        idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setIndex(idx);
  return geo;
}

/** Closed turned ring or disc given as a counter-clockwise (r, z) section. */
export const ring = (rIn: number, rOut: number, z0: number, z1: number, bevel = 0.04, segments = 96): THREE.BufferGeometry => {
  const lo = Math.min(z0, z1);
  const hi = Math.max(z0, z1);
  const b = Math.min(bevel, (hi - lo) * 0.45, rOut - rIn > 0 ? (rOut - rIn) * 0.45 : bevel);
  const p: V2[] =
    rIn > 0
      ? [[rIn, lo + b], [rIn + b, lo], [rOut - b, lo], [rOut, lo + b], [rOut, hi - b], [rOut - b, hi], [rIn + b, hi], [rIn, hi - b], [rIn, lo + b]]
      : [[0, lo], [rOut - b, lo], [rOut, lo + b], [rOut, hi - b], [rOut - b, hi], [0, hi]];
  return turned(p, segments);
};

export function merge(...geos: (THREE.BufferGeometry | null | undefined)[]): THREE.BufferGeometry {
  const list = geos.filter((g): g is THREE.BufferGeometry => !!g).map((g) => {
    const c = g.index ? g.toNonIndexed() : g;
    for (const name of Object.keys(c.attributes)) if (name !== 'position' && name !== 'normal') c.deleteAttribute(name);
    return c;
  });
  const out = mergeGeometries(list, false);
  if (!out) throw new Error('Geometry merge failed');
  return out;
}

export const moved = (g: THREE.BufferGeometry, x: number, y: number, z = 0): THREE.BufferGeometry => g.translate(x, y, z);

/** Openings between wheel spokes: rounded annular sectors. */
export function spokeWindows(rIn: number, rOut: number, count: number, spokeWidth: number, fillet = 0.35): V2[][] {
  const out: V2[][] = [];
  for (let i = 0; i < count; i++) {
    const a0 = (i / count) * TAU;
    const a1 = ((i + 1) / count) * TAU;
    const gapOut = spokeWidth * 0.38 / rOut;
    const gapIn = spokeWidth * 0.5 / rIn;
    const fOut = fillet / rOut;
    const fIn = (fillet * 0.6) / rIn;
    const pts: V2[] = [];
    pts.push(...arc(rOut, a0 + gapOut + fOut, a1 - gapOut - fOut, 18));
    pts.push(polar(rOut - fillet * 0.3, a1 - gapOut - fOut * 0.3), polar(rOut - fillet, a1 - gapOut));
    pts.push(polar(rIn + fillet * 0.6, a1 - gapIn), polar(rIn + fillet * 0.18, a1 - gapIn - fIn * 0.3));
    pts.push(...arc(rIn, a1 - gapIn - fIn, a0 + gapIn + fIn, 6));
    pts.push(polar(rIn + fillet * 0.18, a0 + gapIn + fIn * 0.3), polar(rIn + fillet * 0.6, a0 + gapIn));
    pts.push(polar(rOut - fillet, a0 + gapOut), polar(rOut - fillet * 0.3, a0 + gapOut + fOut * 0.3));
    out.push(pts.reverse());
  }
  return out;
}

export const circle = (r: number, n = 40, c: V2 = [0, 0]): V2[] => arc(r, 0, TAU * (1 - 1 / n), n - 1, c);

/** Slotted screw head, sitting on z = 0 and rising towards -z (movement side). */
export function screwHead(r: number, h = 0.22): THREE.BufferGeometry {
  const w = r * 0.17;
  const a = Math.asin(w / r);
  const upper = [...arc(r, a, Math.PI - a, 16)];
  const lower = [...arc(r, Math.PI + a, TAU - a, 16)];
  const b = Math.min(0.05, r * 0.12);
  return merge(slab(upper, 0, -h, { bevel: b }), slab(lower, 0, -h, { bevel: b }), slab(circle(r * 0.96, 24), 0, -h * 0.35));
}

/** Jewel bearing with an oil sink, facing -z; the pivot hole is left open. */
export function jewelRing(r: number, hole: number, h = 0.16): THREE.BufferGeometry {
  return turned(
    [
      [hole, 0],
      [hole, -h * 0.35],
      [hole + (r - hole) * 0.42, -h * 0.78],
      [r * 0.82, -h],
      [r * 0.94, -h * 0.92],
      [r, -h * 0.6],
      [r, 0],
    ],
    28,
    40,
  );
}

/** Flat ribbon (spring strip) whose centre line can be rewritten every frame. */
export class Ribbon {
  readonly geometry = new THREE.BufferGeometry();
  private readonly pos: THREE.BufferAttribute;
  private readonly nor: THREE.BufferAttribute;

  constructor(
    private readonly samples: number,
    private readonly half: number,
    private readonly z0: number,
    private readonly z1: number,
  ) {
    const count = (samples + 1) * 8;
    this.pos = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.nor = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const idx: number[] = [];
    for (let i = 0; i < samples; i++) {
      const a = i * 8;
      const b = a + 8;
      for (let f = 0; f < 4; f++) {
        const p = a + f * 2;
        const q = b + f * 2;
        idx.push(p, q, p + 1, p + 1, q, q + 1);
      }
    }
    this.geometry.setAttribute('position', this.pos);
    this.geometry.setAttribute('normal', this.nor);
    this.geometry.setIndex(idx);
  }

  update(at: (i: number) => V2): void {
    const { samples, half, z0, z1 } = this;
    const P = this.pos.array as Float32Array;
    const N = this.nor.array as Float32Array;
    let prev = at(0);
    let cur = prev;
    let next = at(1);
    let o = 0;
    for (let i = 0; i <= samples; i++) {
      let tx = next[0] - prev[0];
      let ty = next[1] - prev[1];
      const l = Math.hypot(tx, ty) || 1;
      tx /= l;
      ty /= l;
      const nx = ty;
      const ny = -tx;
      const ox = cur[0] + nx * half;
      const oy = cur[1] + ny * half;
      const ix = cur[0] - nx * half;
      const iy = cur[1] - ny * half;
      // Faces: outer, top (+z), inner, bottom (-z). Two vertices each.
      const put = (x: number, y: number, z: number, a: number, b: number, c: number) => {
        P[o] = x; P[o + 1] = y; P[o + 2] = z;
        N[o] = a; N[o + 1] = b; N[o + 2] = c;
        o += 3;
      };
      put(ox, oy, z0, nx, ny, 0);
      put(ox, oy, z1, nx, ny, 0);
      put(ox, oy, z1, 0, 0, 1);
      put(ix, iy, z1, 0, 0, 1);
      put(ix, iy, z1, -nx, -ny, 0);
      put(ix, iy, z0, -nx, -ny, 0);
      put(ix, iy, z0, 0, 0, -1);
      put(ox, oy, z0, 0, 0, -1);
      prev = cur;
      cur = next;
      next = i + 2 <= samples ? at(i + 2) : cur;
    }
    this.pos.needsUpdate = true;
    this.nor.needsUpdate = true;
    if (!this.geometry.boundingSphere) this.geometry.computeBoundingSphere();
  }
}
