import { polar, TAU, type V2 } from './vec';

/**
 * Generic cycloidal-form gear outline, drawn for this model.
 *
 * Addenda are epicycloids rolled by a circle of half the mate's pitch radius and dedenda
 * are radial, which makes each wheel/pinion pair conjugate: the teeth stay in contact at
 * constant ratio without interpenetrating. This is a consistent drawing method, not a
 * claim about the tooth form ETA cuts (Evidence Pack gap G01).
 */
export interface GearSpec {
  teeth: number;
  module: number;
  mateTeeth: number;
  /** Tooth thickness as a share of circular pitch. */
  thickness: number;
  /** Addendum limit, in modules. */
  addendum: number;
  /** Dedendum, in modules. Must exceed the mate's addendum. */
  dedendum: number;
  /** Points per flank. */
  detail?: number;
}

export const pitchRadius = (teeth: number, module: number): number => (teeth * module) / 2;

function epicycloid(base: number, roll: number, t: number): { r: number; a: number } {
  const k = (base + roll) / roll;
  const x = (base + roll) * Math.cos(t) - roll * Math.cos(k * t);
  const y = (base + roll) * Math.sin(t) - roll * Math.sin(k * t);
  return { r: Math.hypot(x, y), a: Math.atan2(y, x) };
}

/** Outline in gear coordinates, counter-clockwise, with a tooth centred on angle 0. */
export function gearOutline(spec: GearSpec): V2[] {
  const { teeth, module, mateTeeth, thickness, addendum, dedendum } = spec;
  const detail = spec.detail ?? 5;
  const rp = pitchRadius(teeth, module);
  const roll = pitchRadius(mateTeeth, module) / 2;
  const root = rp - dedendum * module;
  const halfTooth = (thickness * TAU) / teeth / 2;
  const tipFlat = halfTooth * 0.12;
  const rMax = rp + addendum * module;

  // Walk the epicycloid until the flanks nearly meet or the addendum limit is reached.
  let tEnd = 0;
  for (let t = 0; t < Math.PI; t += 0.0005) {
    const e = epicycloid(rp, roll, t);
    if (e.r > rMax || e.a > halfTooth - tipFlat) break;
    tEnd = t;
  }
  const flank: { r: number; a: number }[] = [];
  for (let i = 0; i <= detail; i++) {
    // Height grows with t², so square-root spacing gives even radial steps.
    const e = epicycloid(rp, roll, tEnd * Math.sqrt(i / detail));
    flank.push({ r: e.r, a: -halfTooth + e.a });
  }
  const tip = flank[flank.length - 1]!;
  const crown = tip.r + Math.min(module * 0.12, Math.abs(tip.a) * tip.r * 0.35);

  const pts: V2[] = [];
  const pitch = TAU / teeth;
  const gapHalf = pitch / 2 - halfTooth;
  for (let i = 0; i < teeth; i++) {
    const c = i * pitch;
    pts.push(polar(root, c - halfTooth - gapHalf * 0.55));
    pts.push(polar(root + (rp - root) * 0.12, c - halfTooth - gapHalf * 0.08));
    for (const f of flank) pts.push(polar(f.r, c + f.a));
    pts.push(polar(crown, c));
    for (let k = flank.length - 1; k >= 0; k--) pts.push(polar(flank[k]!.r, c - flank[k]!.a));
    pts.push(polar(root + (rp - root) * 0.12, c + halfTooth + gapHalf * 0.08));
    pts.push(polar(root, c + halfTooth + gapHalf * 0.55));
  }
  return pts;
}

export const wheel = (teeth: number, module: number, mateTeeth: number): GearSpec => ({
  teeth,
  module,
  mateTeeth,
  thickness: 0.46,
  addendum: 1.35,
  dedendum: 1.15,
});

export const pinion = (teeth: number, module: number, mateTeeth: number): GearSpec => ({
  teeth,
  module,
  mateTeeth,
  thickness: 0.4,
  addendum: 0.7,
  dedendum: 1.75,
  detail: 4,
});

/**
 * Angular offset for the driven gear so that, at zero displacement, a tooth of the driver
 * on the line of centres faces a gap of the driven gear.
 * `lineAngle` points from driver centre to driven centre; angles are mathematical (CCW).
 */
export function meshOffset(driverTeeth: number, driverOffset: number, drivenTeeth: number, lineAngle: number): number {
  const a = ((lineAngle - driverOffset) * driverTeeth) / TAU;
  const want = 0.5 - a;
  const offset = lineAngle + Math.PI - (want * TAU) / drivenTeeth;
  const pitch = TAU / drivenTeeth;
  return ((offset % pitch) + pitch) % pitch;
}
