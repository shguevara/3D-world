export type V2 = readonly [number, number];

export const TAU = Math.PI * 2;
export const rad = (deg: number): number => (deg * Math.PI) / 180;
export const deg = (r: number): number => (r * 180) / Math.PI;

export const add = (a: V2, b: V2): V2 => [a[0] + b[0], a[1] + b[1]];
export const sub = (a: V2, b: V2): V2 => [a[0] - b[0], a[1] - b[1]];
export const mul = (a: V2, k: number): V2 => [a[0] * k, a[1] * k];
export const cross = (a: V2, b: V2): number => a[0] * b[1] - a[1] * b[0];
export const dot = (a: V2, b: V2): number => a[0] * b[0] + a[1] * b[1];
export const len = (a: V2): number => Math.hypot(a[0], a[1]);
export const norm = (a: V2): V2 => mul(a, 1 / len(a));
export const polar = (r: number, a: number): V2 => [r * Math.cos(a), r * Math.sin(a)];
export const rot = (p: V2, a: number): V2 => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [p[0] * c - p[1] * s, p[0] * s + p[1] * c];
};
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const lerpV = (a: V2, b: V2, t: number): V2 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
export const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));
export const dist = (a: V2, b: V2): number => len(sub(a, b));

export const place = (pts: readonly V2[], origin: V2, angle: number): V2[] => pts.map((p) => add(origin, rot(p, angle)));

export function pointInPolygon(p: V2, poly: readonly V2[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]!;
    const b = poly[j]!;
    if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

export function distToSegment(p: V2, a: V2, b: V2): number {
  const ab = sub(b, a);
  const t = clamp(dot(sub(p, a), ab) / (dot(ab, ab) || 1), 0, 1);
  return dist(p, add(a, mul(ab, t)));
}

/** Deepest distance by which any of the points lies inside a closed polygon (0 = outside). */
export function intrusion(pts: readonly V2[], poly: readonly V2[]): number {
  let worst = 0;
  for (const p of pts) {
    if (!pointInPolygon(p, poly)) continue;
    let d = Infinity;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) d = Math.min(d, distToSegment(p, poly[j]!, poly[i]!));
    worst = Math.max(worst, d);
  }
  return worst;
}

/** Deepest vertex intrusion in either direction. Both arguments must be complete outlines. */
export const penetration = (a: readonly V2[], b: readonly V2[]): number => Math.max(intrusion(a, b), intrusion(b, a));

/** Closed polygon with individually rounded corners: [x, y, filletRadius]. */
export function roundedPolygon(corners: readonly (readonly [number, number, number?])[], steps = 8): V2[] {
  const out: V2[] = [];
  const n = corners.length;
  for (let i = 0; i < n; i++) {
    const c = corners[i]!;
    const p: V2 = [c[0], c[1]];
    const r = c[2] ?? 0;
    if (r <= 0) {
      out.push(p);
      continue;
    }
    const prev = corners[(i + n - 1) % n]!;
    const next = corners[(i + 1) % n]!;
    const d1 = norm(sub([prev[0], prev[1]], p));
    const d2 = norm(sub([next[0], next[1]], p));
    const half = Math.acos(clamp(dot(d1, d2), -1, 1)) / 2;
    const maxT = Math.min(dist([prev[0], prev[1]], p), dist([next[0], next[1]], p)) * 0.49;
    const t = Math.min(r / Math.tan(half), maxT);
    const a = add(p, mul(d1, t));
    const b = add(p, mul(d2, t));
    for (let k = 0; k <= steps; k++) {
      const s = k / steps;
      // Quadratic fillet: visually indistinguishable from an arc at these sizes.
      const u = lerpV(a, p, s);
      const v = lerpV(p, b, s);
      out.push(lerpV(u, v, s));
    }
  }
  return out;
}

export function arc(r: number, from: number, to: number, steps: number, centre: V2 = [0, 0]): V2[] {
  const out: V2[] = [];
  for (let i = 0; i <= steps; i++) out.push(add(centre, polar(r, lerp(from, to, i / steps))));
  return out;
}

export const toPath = (pts: readonly V2[], digits = 3): string =>
  `M${pts.map((p) => `${p[0].toFixed(digits)} ${p[1].toFixed(digits)}`).join('L')}Z`;
