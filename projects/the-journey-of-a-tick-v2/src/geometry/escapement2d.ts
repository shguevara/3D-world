import { IMPULSE_SHARE, TEETH, U_BANK_END, U_DROP, U_IMPULSE, U_NEUTRAL } from '../core/constants';
import { increment, type Pallet } from '../core/mechanism';
import { BALANCE_DIST, ESCAPE_RADIUS, PALLET_DIST } from './layout';
import { add, arc, clamp, cross, dot, len, lerp, mul, norm, polar, rad, rot, roundedPolygon, sub, TAU, type V2 } from './vec';

/**
 * Schematic Swiss lever escapement that is geometrically consistent with the synthetic
 * phase schedule.
 *
 * Local frame: escape wheel at the origin, pallet pivot at (0, D), balance at (0, D + C).
 * Angles are mathematical (CCW) radians. The wheel turns CCW here, which is the contracted
 * negative (anticlockwise from the dial) direction.
 *
 * Rather than drawing a fork and animating it independently, the fork angle is SOLVED:
 *  - unlock and banking: from the impulse jewel driving the fork slot;
 *  - impulse: from tooth/pallet contact, so a pushing tooth always touches the jewel it pushes.
 * Pallet faces are constructed to make those solutions meet. All angles are enlarged for
 * readability and none is a measured ETA value (gap G02). Recoil is omitted (MC Â§5).
 */

const D = PALLET_DIST;
const C = BALANCE_DIST - PALLET_DIST;
const R = ESCAPE_RADIUS;

export const ESC = {
  R,
  palletPivot: [0, D] as V2,
  balancePivot: [0, D + C] as V2,
  jewelRadius: 1.03,
  jewelHalfWidth: 0.16,
  rollerRadius: 1.4,
  /** Displayed balance amplitude, degrees. Artistic parameter, not a measured amplitude. */
  balanceAmplitudeDeg: 104,
} as const;

const pitch = TAU / TEETH.escape;
const half = pitch / 2; // 12 deg
const impulseTravel = IMPULSE_SHARE * half; // 9.6 deg
const ENTRY_AT = rad(60);
const EXIT_AT = rad(120);
const P = ESC.palletPivot;

/** Balance rotation (math radians) for a normalised displacement. */
export const balanceAngle = (normalised: number): number => -normalised * rad(ESC.balanceAmplitudeDeg);

export const jewelPosition = (beta: number): V2 =>
  add(ESC.balancePivot, [ESC.jewelRadius * Math.sin(beta), -ESC.jewelRadius * Math.cos(beta)]);

/** Fork angle that would put the slot centre exactly on the jewel. */
const forkForJewel = (beta: number): number => {
  const j = sub(jewelPosition(beta), P);
  return -Math.atan2(j[0], j[1]);
};

const normalisedAt = (u: number) => Math.sin(Math.PI * (u - U_NEUTRAL));
/** Magnitudes for an entry release (fork travels from -BANK to +BANK). */
export const BANK = -forkForJewel(balanceAngle(normalisedAt(0)));
export const LOCK_EDGE = -forkForJewel(balanceAngle(normalisedAt(U_IMPULSE)));

// ---- pallet and tooth construction ----------------------------------------

const inFork = (world: V2, alpha: number): V2 => rot(sub(world, P), -alpha);
const fromFork = (p: V2, alpha: number): V2 => add(P, rot(p, alpha));

const STONE_SHARE = 0.625; // 6 of the 9.6 degrees are taken by the stone, the rest by the tooth face.

const entryLock = inFork(polar(R, ENTRY_AT), -LOCK_EDGE);
const entryDrop = inFork(
  polar(R, ENTRY_AT + impulseTravel * STONE_SHARE),
  lerp(-LOCK_EDGE, LOCK_EDGE, STONE_SHARE),
);
const heelWorld = fromFork(entryDrop, LOCK_EDGE);
/** Heel of the club tooth relative to its toe. */
export const HEEL = {
  r: len(heelWorld),
  lag: ENTRY_AT + impulseTravel - Math.atan2(heelWorld[1], heelWorld[0]),
};
const exitLock = inFork(polar(R, EXIT_AT), LOCK_EDGE);
const exitDrop = inFork(polar(HEEL.r, EXIT_AT + impulseTravel - HEEL.lag), -LOCK_EDGE);

const STONE_LENGTH = 1.0;

interface Stone {
  lock: V2;
  drop: V2;
  outline: V2[];
  /** Unit vector from the working face towards the pallet arm. */
  shank: V2;
}

function makeStone(lock: V2, drop: V2, awayFromWheel: V2): Stone {
  // Locking face is perpendicular to the radius from the pivot, i.e. zero draw, which is
  // exactly what "train held, recoil omitted" requires.
  const t: V2 = norm([-lock[1], lock[0]]);
  const shank = dot(t, awayFromWheel) > 0 ? t : mul(t, -1);
  const back1 = add(lock, mul(shank, STONE_LENGTH));
  const w = sub(drop, lock);
  const across = sub(w, mul(shank, dot(w, shank)));
  const back2 = add(back1, across);
  return { lock, drop, shank, outline: [lock, drop, back2, back1] };
}

export const STONES: Record<Pallet, Stone> = {
  entry: makeStone(entryLock, entryDrop, polar(1, ENTRY_AT)),
  exit: makeStone(exitLock, exitDrop, polar(1, EXIT_AT)),
};

/** Club-tooth escape wheel outline with a toe (locking corner) on angle 0. CCW. */
export const escapeWheelOutline: V2[] = (() => {
  const pts: V2[] = [];
  const rim = R * 0.735;
  for (let i = 0; i < TEETH.escape; i++) {
    const c = i * pitch;
    const at = (r: number, lagDeg: number) => polar(r, c - rad(lagDeg));
    // Back of the tooth, from the rim up to the heel.
    pts.push(...arcLag(rim, c, 18.6, 12.6, 3));
    pts.push(at(R * 0.775, 10.3), at(R * 0.84, 8.1), at(R * 0.92, 6.7), at(R * 0.975, 6.0));
    pts.push(polar(HEEL.r, c - HEEL.lag));
    pts.push(polar(R, c));
    // Undercut front, so that only the toe can touch a locking face.
    pts.push(at(R * 0.975, 0.85), at(R * 0.92, 2.1), at(R * 0.84, 3.3), at(R * 0.775, 3.1));
    pts.push(at(R * 0.745, 1.6));
  }
  return pts;
  function arcLag(r: number, c: number, fromLag: number, toLag: number, n: number): V2[] {
    return arc(r, c - rad(fromLag), c - rad(toLag), n);
  }
})();

// ---- solved fork motion ----------------------------------------------------

const toeAt = (side: Pallet, phi: number): V2 => polar(R, (side === 'entry' ? ENTRY_AT : EXIT_AT) + phi);
const heelAt = (side: Pallet, phi: number): V2 =>
  polar(HEEL.r, (side === 'entry' ? ENTRY_AT : EXIT_AT) + phi - HEEL.lag);

/** Fork angle at which the active tooth just touches the impulse surface, for wheel travel phi. */
function solveContact(side: Pallet, phi: number): number {
  const stone = STONES[side];
  const toe = toeAt(side, phi);
  const heel = heelAt(side, phi);
  const onStone = (a: number) => cross(sub(stone.drop, stone.lock), sub(inFork(toe, a), stone.lock));
  const onTooth = (a: number) => cross(sub(heel, toe), sub(fromFork(stone.drop, a), toe));
  const bisect = (f: (a: number) => number) => {
    let lo = -BANK;
    let hi = BANK;
    let flo = f(lo);
    for (let i = 0; i < 50; i++) {
      const mid = (lo + hi) / 2;
      const fm = f(mid);
      if (fm === 0) return mid;
      if (fm > 0 === flo > 0) {
        lo = mid;
        flo = fm;
      } else hi = mid;
    }
    return (lo + hi) / 2;
  };
  const a = bisect(onStone);
  const face = sub(stone.drop, stone.lock);
  const along = dot(sub(inFork(toe, a), stone.lock), face) / dot(face, face);
  return along <= 1 ? a : bisect(onTooth);
}

const SAMPLES = 64;
const contactTable: Record<Pallet, number[]> = { entry: [], exit: [] };
for (const side of ['entry', 'exit'] as const) {
  for (let i = 0; i <= SAMPLES; i++) contactTable[side].push(solveContact(side, (impulseTravel * i) / SAMPLES));
}

/** Wheel angle in the local frame: a toe sits on the entry lock whenever qAbs is even. */
export const escapeWheelAngle = (qAbs: number): number => ENTRY_AT + half * qAbs;

/** Deterministic fork angle for the beat interval of `pallet` at position u. */
export function forkAngle(pallet: Pallet, u: number): number {
  const dir = pallet === 'entry' ? 1 : -1;
  if (u >= U_IMPULSE && u <= U_DROP) {
    const x = (increment(u) / IMPULSE_SHARE) * SAMPLES;
    const i = clamp(Math.floor(x), 0, SAMPLES - 1);
    const t = contactTable[pallet];
    return lerp(t[i]!, t[i + 1]!, x - i);
  }
  if (u >= U_BANK_END) return dir * BANK;
  const free = forkForJewel(balanceAngle(dir * normalisedAt(u)));
  return clamp(free, -BANK, BANK);
}

// ---- fork body -------------------------------------------------------------

const SLOT_HALF = 0.205;
const holder = (s: Stone): V2[] => {
  // Arm end that grips the outer part of a stone.
  const w = sub(s.outline[2]!, s.outline[3]!);
  const n = norm(w);
  const pad = 0.17;
  const at = (k: number, side: number) => add(add(s.lock, mul(s.shank, k)), side > 0 ? add(w, mul(n, pad)) : mul(n, -pad));
  return [at(0.42, -1), at(0.42, 1), at(STONE_LENGTH + 0.16, 1), at(STONE_LENGTH + 0.16, -1)];
};
export const STONE_HOLDERS: Record<Pallet, V2[]> = { entry: holder(STONES.entry), exit: holder(STONES.exit) };

/**
 * One continuous outline for hub, arms and lever, in fork coordinates (+y towards the
 * balance). Counter-clockwise: entry arm, lever with slot and horns, exit arm.
 */
export const forkOutline: V2[] = (() => {
  type Corner = [number, number, number];
  const e = STONE_HOLDERS.entry; // [low outer, low inner, high inner, high outer]
  const x = STONE_HOLDERS.exit;
  const c = (p: V2, r: number): Corner => [p[0], p[1], r];
  const entryArm: Corner[] = [
    [0.12, -0.32, 0.2],
    [e[1]![0] * 0.62, lerp(e[1]![1], e[2]![1], 0.62), 0.45],
    c(e[1]!, 0.05),
    c(e[0]!, 0.06),
    c(e[3]!, 0.16),
    [e[2]![0] * 0.66, e[2]![1] + 0.3, 0.7],
  ];
  const exitArm: Corner[] = [
    [x[3]![0] * 0.66, x[3]![1] + 0.3, 0.7],
    c(x[2]!, 0.16),
    c(x[1]!, 0.06),
    c(x[0]!, 0.05),
    [x[0]![0] * 0.62, lerp(x[0]![1], x[3]![1], 0.62), 0.45],
    [-0.12, -0.32, 0.2],
  ];
  const right: Corner[] = [
    [0.34, 0.62, 0.5],
    [0.19, 1.3, 0.8],
    [0.17, 2.35, 0.5],
    [0.46, 2.85, 0.35],
    [0.66, 3.34, 0.14],
    [0.6, 3.62, 0.05],
    [0.36, 3.47, 0.08],
    [SLOT_HALF, 3.42, 0.02],
    [SLOT_HALF, 3.06, 0.06],
  ];
  const left = right.map(([px, py, r]): Corner => [-px, py, r]).reverse();
  return roundedPolygon([...entryArm, ...right, ...left, ...exitArm], 6);
})();

/** Impulse jewel cross-section in balance coordinates (jewel at -y when beta = 0). */
export const jewelOutline: V2[] = (() => {
  const w = ESC.jewelHalfWidth;
  const pts = arc(w, rad(150), rad(390), 14);
  return pts.map((p) => add([0, -ESC.jewelRadius], p));
})();

export const BANKING_PINS: { centre: V2; radius: number }[] = [1, -1].map((s) => {
  // Pins touch the lever flank at y = 1.75 exactly when the fork is fully banked.
  const radius = 0.16;
  const y = 1.75;
  const halfWidth = 0.188;
  const local: V2 = [s * (halfWidth + radius), y];
  return { centre: add(P, rot(local, -s * BANK)), radius };
});

export interface EscapementPose {
  wheel: number;
  fork: number;
  balance: number;
}

export function escapementPose(s: { qAbs: number; activePallet: Pallet; u: number; balance: number }): EscapementPose {
  return { wheel: escapeWheelAngle(s.qAbs), fork: forkAngle(s.activePallet, s.u), balance: balanceAngle(s.balance) };
}

/** Current tooth/pallet contact in the local frame, or null when nothing touches. */
export function contactPoint(s: { activePallet: Pallet; u: number; lockedOn: Pallet | null }): V2 | null {
  if (s.lockedOn) return polar(R, s.lockedOn === 'entry' ? ENTRY_AT : EXIT_AT);
  if (s.u > U_IMPULSE && s.u < U_DROP) {
    const phi = increment(s.u) * half;
    const toe = toeAt(s.activePallet, phi);
    const drop = fromFork(STONES[s.activePallet].drop, forkAngle(s.activePallet, s.u));
    return phi < impulseTravel * STONE_SHARE ? toe : drop;
  }
  return null;
}
