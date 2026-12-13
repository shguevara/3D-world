import { BARREL_TURNS_FULL_RESERVE } from '../core/constants';
import { lerp, TAU, type V2 } from './vec';

/** Qualitative hairspring: outer end anchored, inner end carried by the balance. */
export const HAIRSPRING = { inner: 0.72, outer: 3.35, turns: 10.25, width: 0.055, height: 0.2 } as const;

/**
 * Centre line in balance coordinates of the fixed frame. The balance rotation is spread
 * linearly along the strip, so coils open and close while the stud end never moves.
 */
export function hairspringPoint(s: number, beta: number, studAngle: number): V2 {
  const { inner, outer, turns } = HAIRSPRING;
  // Last part lifts outwards slightly to reach the stud.
  const r = lerp(inner, outer, s) + 0.28 * Math.max(0, (s - 0.93) / 0.07) ** 2;
  const a = studAngle - (1 - s) * turns * TAU + beta * (1 - s);
  return [r * Math.cos(a), r * Math.sin(a)];
}

/**
 * Qualitative mainspring of constant strip length in a drum. When run down the coils lie
 * against the wall; when wound they wrap the arbor. The strip pitch is chosen so that the
 * difference in turns equals the 6.5 barrel turns of the synthetic full reserve, which
 * keeps arbor, barrel and spring mutually consistent. No real ETA spring is described.
 */
export const MAINSPRING = { arbor: 1.75, wall: 7.15, height: 1.2 } as const;

const AREA = (MAINSPRING.wall ** 2 - MAINSPRING.arbor ** 2) / 2;
const N = 900;

const woundR = (s: number) => Math.sqrt(MAINSPRING.arbor ** 2 + s * AREA);
const slackR = (s: number) => Math.sqrt(MAINSPRING.wall ** 2 - (1 - s) * AREA);

/** Radius along the strip, s = 0 at the arbor hook, s = 1 at the drum wall. */
function radiusAt(s: number, wind: number): number {
  // Ends stay attached: the first coil always leaves the arbor, the last reaches the wall.
  const toArbor = 1 - Math.min(1, s / 0.035) ** 0.8;
  const toWall = Math.max(0, (s - 0.955) / 0.045) ** 1.4;
  const body = lerp(slackR(s), woundR(s), wind);
  const a = lerp(body, MAINSPRING.arbor, Math.max(0, toArbor));
  return lerp(a, MAINSPRING.wall, toWall);
}

function turnsFor(wind: number, pitch: number): number {
  let sum = 0;
  const L = (Math.PI * AREA) / pitch;
  for (let i = 0; i < N; i++) sum += L / N / radiusAt((i + 0.5) / N, wind);
  return sum / TAU;
}

/** Strip pitch such that turns(1) - turns(0) matches the model's reserve in barrel turns. */
export const MAINSPRING_PITCH = (turnsFor(1, 1) - turnsFor(0, 1)) / BARREL_TURNS_FULL_RESERVE;

export interface SpringShape {
  points: V2[];
  /** Total angle from the drum hook inwards to the arbor hook, radians, positive CCW. */
  totalAngle: number;
}

/** Centre line with the outer end at angle 0 of the drum. */
export function mainspringShape(wind: number, samples = 720): SpringShape {
  const L = (Math.PI * AREA) / MAINSPRING_PITCH;
  const points: V2[] = new Array(samples + 1);
  let a = 0;
  // Walk inwards from the wall. CCW-positive towards the arbor, so turning the arbor CCW
  // (the winding direction, seen from the dial) adds turns.
  for (let i = samples; i >= 0; i--) {
    const s = i / samples;
    const r = radiusAt(s, wind);
    points[i] = [r * Math.cos(a), r * Math.sin(a)];
    if (i > 0) a += L / samples / radiusAt((i - 0.5) / samples, wind);
  }
  return { points, totalAngle: a };
}
