import { DEG_PER_RELEASE, INITIAL_HAND_DEG, type ArborId } from './constants';

/**
 * Deterministic derivation of every displayed angle from the shared train coordinate q.
 * Angles are unwrapped degrees; positive = clockwise seen from the dial.
 */
export interface TrainAngles extends Record<ArborId, number> {}

export function trainAngles(q: number): TrainAngles {
  return {
    barrel: DEG_PER_RELEASE.barrel * q,
    centre: DEG_PER_RELEASE.centre * q,
    third: DEG_PER_RELEASE.third * q,
    fourth: DEG_PER_RELEASE.fourth * q,
    escape: DEG_PER_RELEASE.escape * q,
    minuteWheel: DEG_PER_RELEASE.minuteWheel * q,
    hourWheel: DEG_PER_RELEASE.hourWheel * q,
  };
}

/** Hands ride on the fourth arbor, the cannon pinion and the hour wheel respectively. */
export function handAngles(q: number): { second: number; minute: number; hour: number } {
  return {
    second: INITIAL_HAND_DEG.second + DEG_PER_RELEASE.fourth * q,
    minute: INITIAL_HAND_DEG.minute + DEG_PER_RELEASE.centre * q,
    hour: INITIAL_HAND_DEG.hour + DEG_PER_RELEASE.hourWheel * q,
  };
}

export function formatClock(totalSeconds: number): string {
  // Guard against 59.9999999 from accumulated interpolation.
  const s = Math.floor(totalSeconds + 1e-6);
  const wrapped = ((s % 43_200) + 43_200) % 43_200;
  const h = Math.floor(wrapped / 3600) || 12;
  const m = Math.floor((wrapped % 3600) / 60);
  const sec = wrapped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}
