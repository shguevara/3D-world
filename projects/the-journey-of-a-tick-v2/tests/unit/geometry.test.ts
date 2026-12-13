import { describe, expect, it } from 'vitest';
import { MESHES, TEETH } from '../../src/core/constants';
import { trainAngles } from '../../src/core/kinematics';
import { Mechanism, palletOf } from '../../src/core/mechanism';
import {
  balanceAngle,
  BANK,
  BANKING_PINS,
  ESC,
  escapementPose,
  escapeWheelOutline,
  forkAngle,
  forkOutline,
  HEEL,
  jewelOutline,
  jewelPosition,
  LOCK_EDGE,
  STONES,
} from '../../src/geometry/escapement2d';
import { pitchRadius } from '../../src/geometry/gears2d';
import { DIST, GEAR, MOVEMENT_RADIUS, outline, PHASE, SHAFT, toMath, type GearId, type ShaftId } from '../../src/geometry/layout';
import { hairspringPoint, MAINSPRING_PITCH, mainspringShape } from '../../src/geometry/spirals';
import { arc, deg, dist, intrusion, penetration, place, rot, sub, TAU, type V2 } from '../../src/geometry/vec';

const near = (pts: V2[], c: V2, r: number) => pts.filter((p) => dist(p, c) < r);

describe('M10 gear layout', () => {
  const pairs: { a: GearId; b: GearId; sa: ShaftId; sb: ShaftId; d: number }[] = [
    { a: 'barrel', b: 'centrePinion', sa: 'barrel', sb: 'centre', d: DIST.barrelCentre },
    { a: 'centre', b: 'thirdPinion', sa: 'centre', sb: 'third', d: DIST.centreThird },
    { a: 'third', b: 'fourthPinion', sa: 'third', sb: 'fourth', d: DIST.thirdFourth },
    { a: 'fourth', b: 'escapePinion', sa: 'fourth', sb: 'escape', d: DIST.fourthEscape },
    { a: 'cannon', b: 'minuteWheel', sa: 'centre', sb: 'minuteWheel', d: DIST.cannonMinute },
    { a: 'minutePinion', b: 'hourWheel', sa: 'minuteWheel', sb: 'centre', d: DIST.minuteHour },
    { a: 'ratchet', b: 'crownWheel', sa: 'barrel', sb: 'crownWheel', d: DIST.ratchetCrown },
  ];

  it.each(pairs)('$a/$b: same module and shaft spacing equal to the pitch radii', ({ a, b, sa, sb, d }) => {
    expect(GEAR[a].module).toBe(GEAR[b].module);
    const sum = pitchRadius(GEAR[a].teeth, GEAR[a].module) + pitchRadius(GEAR[b].teeth, GEAR[b].module);
    expect(d).toBeCloseTo(sum, 9);
    expect(dist(SHAFT[sa], SHAFT[sb])).toBeCloseTo(sum, 9);
  });

  it('draws exactly the scheduled tooth counts', () => {
    for (const id of ['barrel', 'centre', 'third', 'fourth', 'centrePinion', 'thirdPinion', 'fourthPinion', 'escapePinion', 'cannon', 'minuteWheel', 'minutePinion', 'hourWheel'] as const) {
      expect(GEAR[id].teeth).toBe(TEETH[id]);
    }
  });

  it('shows no interpenetration in any running mesh over several tooth pitches', () => {
    const arborOf: Partial<Record<GearId, keyof ReturnType<typeof trainAngles>>> = {
      barrel: 'barrel', centrePinion: 'centre', centre: 'centre', thirdPinion: 'third', third: 'third',
      fourthPinion: 'fourth', fourth: 'fourth', escapePinion: 'escape', cannon: 'centre',
      minuteWheel: 'minuteWheel', minutePinion: 'minuteWheel', hourWheel: 'hourWheel',
    };
    for (const { a, b, sa, sb } of pairs.slice(0, 6)) {
      const arb = arborOf[a]!;
      const perRelease = Math.abs(trainAngles(1)[arb]);
      const pitchDeg = 360 / GEAR[a].teeth;
      let worst = 0;
      for (let i = 0; i < 48; i++) {
        const q = ((i / 48) * 2 * pitchDeg) / perRelease;
        const t = trainAngles(q);
        const A = place(outline(a), SHAFT[sa], PHASE[a] + toMath(t[arb]));
        const B = place(outline(b), SHAFT[sb], PHASE[b] + toMath(t[arborOf[b]!]));
        const ra = pitchRadius(GEAR[a].teeth, GEAR[a].module);
        const dir = sub(SHAFT[sb], SHAFT[sa]);
        const L = Math.hypot(dir[0], dir[1]);
        const contact: V2 = [SHAFT[sa][0] + (dir[0] / L) * ra, SHAFT[sa][1] + (dir[1] / L) * ra];
        const win = GEAR[a].module * 9;
        const overlap = intrusion(near(A, contact, win), B);
        const overlap2 = intrusion(near(B, contact, win), A);
        worst = Math.max(worst, overlap, overlap2);
      }
      // 4% of a module is far below a pixel in every view.
      expect(worst / GEAR[a].module, `${a}/${b}`).toBeLessThan(0.04);
    }
  });

  it('keeps every wheel inside the 36.6 mm envelope and clear of foreign arbors on its level', () => {
    const ext: [GearId, ShaftId][] = [['barrel', 'barrel'], ['centre', 'centre'], ['third', 'third'], ['fourth', 'fourth']];
    for (const [g, s] of ext) {
      const r = Math.max(...outline(g).map((p) => Math.hypot(p[0], p[1])));
      expect(dist(SHAFT[s], [0, 0]) + r).toBeLessThan(MOVEMENT_RADIUS);
      for (const other of ['barrel', 'centre', 'third', 'fourth', 'escape', 'pallet', 'balance'] as const) {
        if (other === s) continue;
        expect(dist(SHAFT[other], SHAFT[s]) - r, `${g} vs ${other} arbor`).toBeGreaterThan(0.2);
      }
    }
    expect(dist(SHAFT.balance, [0, 0]) + 5.3).toBeLessThan(MOVEMENT_RADIUS);
  });

  it('covers all contracted meshes', () => {
    expect(MESHES).toHaveLength(6);
  });
});

describe('escapement geometry against the canonical phase', () => {
  const C0: V2 = [0, 0];
  const jewelAt = (beta: number) => place(jewelOutline, ESC.balancePivot, beta);

  it('has sensible construction values', () => {
    expect(deg(BANK)).toBeGreaterThan(6);
    expect(deg(BANK)).toBeLessThan(9);
    expect(LOCK_EDGE).toBeLessThan(BANK * 0.65);
    expect(deg(HEEL.lag)).toBeGreaterThan(2);
    expect(HEEL.r).toBeGreaterThan(ESC.R);
  });

  it('moves the fork monotonically and continuously on both sides', () => {
    for (const side of ['entry', 'exit'] as const) {
      const dir = side === 'entry' ? 1 : -1;
      let prev = forkAngle(side, 0);
      expect(prev).toBeCloseTo(-dir * BANK, 6);
      for (let i = 1; i <= 4000; i++) {
        const a = forkAngle(side, i / 4000);
        expect((a - prev) * dir).toBeGreaterThan(-1e-4);
        expect(Math.abs(a - prev)).toBeLessThan(0.006);
        prev = a;
      }
      expect(prev).toBeCloseTo(dir * BANK, 9);
    }
  });

  it('never drives a tooth through a pallet, either side, at any phase', () => {
    let worst = 0;
    let at = '';
    for (const cycle of [0, 1, 2, 3]) {
      for (let i = 0; i <= 1000; i++) {
        const u = i / 1000;
        const inc = u <= 0.04 ? 0 : u < 0.12 ? (0.8 * (u - 0.04)) / 0.08 : u < 0.15 ? 0.8 + (0.2 * (u - 0.12)) / 0.03 : 1;
        const pose = escapementPose({ qAbs: cycle + inc, activePallet: palletOf(cycle), u, balance: 0 });
        const wheel = place(escapeWheelOutline, C0, pose.wheel);
        for (const side of ['entry', 'exit'] as const) {
          const stone = place(STONES[side].outline, ESC.palletPivot, pose.fork);
          const d = intrusion(near(wheel, stone[0]!, 1.6), stone);
          const e = intrusion(stone, wheel);
          if (Math.max(d, e) > worst) {
            worst = Math.max(d, e);
            at = `${side} cycle ${cycle} u ${u}`;
          }
        }
        expect(penetration(wheel, place(forkOutline, ESC.palletPivot, pose.fork))).toBe(0);
      }
    }
    expect(worst, at).toBeLessThan(0.012);
  });

  it('keeps a locked tooth on the locking face of the pallet that holds it', () => {
    const m = new Mechanism();
    for (let i = 0; i < 30; i++) {
      const s = m.snapshot();
      if (s.lockedOn) {
        const pose = escapementPose(s);
        const toe = rot([ESC.R, 0], (s.lockedOn === 'entry' ? TAU / 6 : TAU / 3));
        const stone = STONES[s.lockedOn];
        const local = rot(sub(toe, ESC.palletPivot), -pose.fork);
        const along = (local[0] - stone.lock[0]) * stone.shank[0] + (local[1] - stone.lock[1]) * stone.shank[1];
        const face = Math.hypot(local[0] - stone.lock[0] - along * stone.shank[0], local[1] - stone.lock[1] - along * stone.shank[1]);
        expect(face).toBeLessThan(0.012);
        expect(along).toBeGreaterThan(-0.005);
      }
      m.stepPhase();
    }
  });

  it('lets the impulse jewel enter, drive and leave the slot without passing through the horns', () => {
    let worst = 0;
    let at = '';
    for (const cycle of [0, 1]) {
      for (let i = 0; i <= 1000; i++) {
        const u = i / 1000;
        const sign = cycle === 0 ? 1 : -1;
        const beta = balanceAngle(sign * Math.sin(Math.PI * (u - 0.08)));
        const fork = place(forkOutline, ESC.palletPivot, forkAngle(palletOf(cycle), u));
        const d = penetration(jewelAt(beta), fork);
        if (d > worst) {
          worst = d;
          at = `cycle ${cycle} u ${u}`;
        }
      }
    }
    expect(worst, at).toBeLessThan(0.02);
    expect(dist(jewelPosition(0), ESC.balancePivot)).toBeCloseTo(ESC.jewelRadius, 9);
  });

  it('banks the lever against, not through, the pins', () => {
    for (const side of ['entry', 'exit'] as const) {
      const fork = place(forkOutline, ESC.palletPivot, forkAngle(side, 0.5));
      for (const pin of BANKING_PINS) {
        expect(penetration(arc(pin.radius, 0, TAU, 24, pin.centre), fork)).toBeLessThan(0.03);
      }
    }
  });
});

describe('springs', () => {
  it('anchors the outer hairspring end and carries the inner end', () => {
    expect(hairspringPoint(1, 1.2, 0.3)).toEqual(hairspringPoint(1, -0.7, 0.3));
    const a = hairspringPoint(0, 0, 0.3);
    const b = hairspringPoint(0, 0.5, 0.3);
    const turned = rot(a, 0.5);
    expect(b[0]).toBeCloseTo(turned[0], 9);
    expect(b[1]).toBeCloseTo(turned[1], 9);
  });

  it('gains exactly the model reserve in turns between run down and fully wound', () => {
    const gained = (mainspringShape(1).totalAngle - mainspringShape(0).totalAngle) / TAU;
    expect(gained).toBeCloseTo(6.5, 2);
    expect(MAINSPRING_PITCH).toBeGreaterThan(0.12);
    expect(MAINSPRING_PITCH).toBeLessThan(0.35);
  });
});
