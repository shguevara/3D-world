import { TEETH } from '../core/constants';
import { gearOutline, meshOffset, pinion, pitchRadius, wheel, type GearSpec } from './gears2d';
import { add, polar, rad, sub, type V2 } from './vec';

/**
 * Fixed shaft layout, in millimetres, seen from the dial: +x is 3 o'clock (crown),
 * +y is 12 o'clock, +z points towards the wearer's eye.
 *
 * Only the 36.6 mm diameter and 4.5 mm height are reported values [S01 p.1]. Every
 * shaft position, module and elevation below is reconstructed so that the synthetic tooth
 * schedule meshes; none of it is a measured ETA dimension (gap G01).
 */
export const MOVEMENT_RADIUS = 36.6 / 2;
export const MOVEMENT_HEIGHT = 4.5;

export const MODULE = {
  barrel: 0.2,
  centre: 0.15,
  third: 0.14,
  fourth: 0.115,
  cannon: 0.125,
  hour: 0.12,
  winding: 0.2,
} as const;

/** Winding tooth counts are illustrative only; the contract asserts no winding ratio. */
export const WINDING_TEETH = { ratchet: 60, crown: 36, pinion: 14 } as const;

const centreDist = (a: number, b: number, m: number) => pitchRadius(a, m) + pitchRadius(b, m);

export const DIST = {
  barrelCentre: centreDist(TEETH.barrel, TEETH.centrePinion, MODULE.barrel), // 9.0
  centreThird: centreDist(TEETH.centre, TEETH.thirdPinion, MODULE.centre), // 6.75
  thirdFourth: centreDist(TEETH.third, TEETH.fourthPinion, MODULE.third), // 5.95
  fourthEscape: centreDist(TEETH.fourth, TEETH.escapePinion, MODULE.fourth), // 5.06
  cannonMinute: centreDist(TEETH.cannon, TEETH.minuteWheel, MODULE.cannon), // 3.0
  minuteHour: centreDist(TEETH.minutePinion, TEETH.hourWheel, MODULE.hour), // 3.0
  ratchetCrown: centreDist(WINDING_TEETH.ratchet, WINDING_TEETH.crown, MODULE.winding), // 9.6
} as const;

const centre: V2 = [0, 0];
/** Small seconds at 9 o'clock with the crown at 3. */
const fourth: V2 = [-9.5, 0];
const barrel: V2 = polar(DIST.barrelCentre, rad(70));

const third: V2 = (() => {
  const d = 9.5;
  const a = Math.acos((DIST.centreThird ** 2 + d ** 2 - DIST.thirdFourth ** 2) / (2 * DIST.centreThird * d));
  return polar(DIST.centreThird, Math.PI - a);
})();

const escape: V2 = add(fourth, polar(DIST.fourthEscape, rad(-55)));

/** Escapement line of centres: escape -> pallet -> balance. */
export const ESCAPEMENT_LINE = rad(-62);
export const ESCAPE_RADIUS = 2.7;
export const PALLET_DIST = ESCAPE_RADIUS / Math.cos(rad(30));
export const BALANCE_DIST = 7.6;

const pallet: V2 = add(escape, polar(PALLET_DIST, ESCAPEMENT_LINE));
const balance: V2 = add(escape, polar(BALANCE_DIST, ESCAPEMENT_LINE));
const minuteWheel: V2 = polar(DIST.cannonMinute, rad(-38));

const crownWheelR = pitchRadius(WINDING_TEETH.crown, MODULE.winding);
/** Crown wheel rim passes over the winding stem (y = 0). */
const crownWheel: V2 = (() => {
  const dy = barrel[1] - crownWheelR;
  return [barrel[0] + Math.sqrt(DIST.ratchetCrown ** 2 - dy * dy), crownWheelR];
})();

export const SHAFT = { centre, barrel, third, fourth, escape, pallet, balance, minuteWheel, crownWheel } as const;
export type ShaftId = keyof typeof SHAFT;

/** Elevations (z, mm). Dial side of the main plate is 0; the movement extends to -4.5. */
export const Z = {
  plateTop: 0,
  plateBottom: -0.7,
  centreWheel: -0.97,
  barrelBottom: -1.25,
  barrelTop: -2.85,
  barrelTeeth: -1.52,
  escapeWheel: -1.5,
  roller: -1.98,
  fourthWheel: -2.3,
  balanceRim: -2.62,
  thirdWheel: -3.1,
  hairspring: -3.24,
  stem: -3.02,
  bridgeBottom: -3.52,
  bridgeTop: -4.12,
  winding: -4.32,
  back: -4.5,
  minuteWheel: 0.4,
  hourWheel: 0.86,
  dialBack: 1.45,
  dialFace: 1.85,
  handSecond: 2.15,
  handHour: 2.4,
  handMinute: 2.85,
} as const;

export const GEAR = {
  barrel: wheel(TEETH.barrel, MODULE.barrel, TEETH.centrePinion),
  centrePinion: pinion(TEETH.centrePinion, MODULE.barrel, TEETH.barrel),
  centre: wheel(TEETH.centre, MODULE.centre, TEETH.thirdPinion),
  thirdPinion: pinion(TEETH.thirdPinion, MODULE.centre, TEETH.centre),
  third: wheel(TEETH.third, MODULE.third, TEETH.fourthPinion),
  fourthPinion: pinion(TEETH.fourthPinion, MODULE.third, TEETH.third),
  fourth: wheel(TEETH.fourth, MODULE.fourth, TEETH.escapePinion),
  escapePinion: pinion(TEETH.escapePinion, MODULE.fourth, TEETH.fourth),
  cannon: pinion(TEETH.cannon, MODULE.cannon, TEETH.minuteWheel),
  minuteWheel: wheel(TEETH.minuteWheel, MODULE.cannon, TEETH.cannon),
  minutePinion: pinion(TEETH.minutePinion, MODULE.hour, TEETH.hourWheel),
  hourWheel: wheel(TEETH.hourWheel, MODULE.hour, TEETH.minutePinion),
  ratchet: { ...wheel(WINDING_TEETH.ratchet, MODULE.winding, WINDING_TEETH.crown), addendum: 0.85, dedendum: 1.1 },
  crownWheel: { ...wheel(WINDING_TEETH.crown, MODULE.winding, WINDING_TEETH.ratchet), addendum: 0.85, dedendum: 1.1 },
} as const satisfies Record<string, GearSpec>;
export type GearId = keyof typeof GEAR;

const lineAngle = (a: V2, b: V2) => {
  const d = sub(b, a);
  return Math.atan2(d[1], d[0]);
};

/** Assembly phase of every gear (math radians at q = 0). Wheel and pinion of one arbor are fixed together. */
export const PHASE: Record<GearId, number> = (() => {
  const p = {} as Record<GearId, number>;
  p.barrel = 0;
  p.centrePinion = meshOffset(TEETH.barrel, p.barrel, TEETH.centrePinion, lineAngle(barrel, centre));
  p.centre = 0;
  p.thirdPinion = meshOffset(TEETH.centre, p.centre, TEETH.thirdPinion, lineAngle(centre, third));
  p.third = 0;
  p.fourthPinion = meshOffset(TEETH.third, p.third, TEETH.fourthPinion, lineAngle(third, fourth));
  p.fourth = 0;
  p.escapePinion = meshOffset(TEETH.fourth, p.fourth, TEETH.escapePinion, lineAngle(fourth, escape));
  p.cannon = 0;
  p.minuteWheel = meshOffset(TEETH.cannon, p.cannon, TEETH.minuteWheel, lineAngle(centre, minuteWheel));
  p.minutePinion = 0;
  p.hourWheel = meshOffset(TEETH.minutePinion, p.minutePinion, TEETH.hourWheel, lineAngle(minuteWheel, centre));
  p.ratchet = 0;
  p.crownWheel = meshOffset(WINDING_TEETH.ratchet, p.ratchet, WINDING_TEETH.crown, lineAngle(barrel, crownWheel));
  return p;
})();

const cache = new Map<GearId, V2[]>();
export function outline(id: GearId): V2[] {
  let o = cache.get(id);
  if (!o) cache.set(id, (o = gearOutline(GEAR[id])));
  return o;
}

/** Model degrees (clockwise from the dial) to mathematical radians in the xy plane. */
export const toMath = (clockwiseDeg: number): number => -rad(clockwiseDeg);
