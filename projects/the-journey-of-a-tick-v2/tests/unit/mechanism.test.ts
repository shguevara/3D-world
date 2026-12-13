import { describe, expect, it } from 'vitest';
import { DEG_PER_RELEASE, MESHES, RESERVE_INITIAL, RESERVE_MAX, WIND_STEP } from '../../src/core/constants';
import { formatClock, handAngles, trainAngles } from '../../src/core/kinematics';
import { balancePhase, Mechanism, type MechanismEvent, type Snapshot } from '../../src/core/mechanism';

const DEG_TOL = 0.001;

function comparable(s: Snapshot) {
  return { cycle: s.cycle, releases: s.releases, reserve: s.reserve, status: s.status, pallet: s.activePallet };
}

describe('baseline (MC §5 initialisation)', () => {
  it('starts post-banking with no phantom release and the opposite pallet next', () => {
    const s = new Mechanism().snapshot();
    expect(s.u).toBe(0.18);
    expect(s.releases).toBe(0);
    expect(s.q).toBe(0);
    expect(s.reserve).toBe(RESERVE_MAX / 2);
    expect(s.activePallet).toBe('entry');
    expect(s.nextPallet).toBe('exit');
    expect(s.lockedOn).toBe('exit');
    expect(s.transport).toBe('playing');
    expect(formatClock(s.indicatedSeconds)).toBe('10:08:00');
  });
});

describe('M01 one full oscillation', () => {
  it('makes two releases on alternating pallets with the contracted travel', () => {
    const m = new Mechanism();
    const seen: string[] = [];
    m.on((e) => e.type === 'release' && seen.push(e.pallet));
    const a = m.snapshot();
    // Sub-beat chunks so that the individual event path is exercised.
    for (let i = 0; i < 40; i++) m.advance(0.01);
    const b = m.snapshot();
    expect(b.releases - a.releases).toBe(2);
    expect(seen).toEqual(['exit', 'entry']);
    expect(b.u).toBeCloseTo(a.u, 7);
    const ta = trainAngles(a.q);
    const tb = trainAngles(b.q);
    expect(tb.escape - ta.escape).toBeCloseTo(-24, 6);
    expect(tb.fourth - ta.fourth).toBeCloseTo(2.4, 6);
  });
});

describe('M02 long intervals', () => {
  it('60 s: 300 releases, +360 / +6 / +0.5 degrees', () => {
    const m = new Mechanism();
    const a = handAngles(m.snapshot().q);
    m.advance(60);
    const s = m.snapshot();
    const b = handAngles(s.q);
    expect(s.releases).toBe(300);
    expect(Math.abs(b.second - a.second - 360)).toBeLessThan(DEG_TOL);
    expect(Math.abs(b.minute - a.minute - 6)).toBeLessThan(DEG_TOL);
    expect(Math.abs(b.hour - a.hour - 0.5)).toBeLessThan(DEG_TOL);
    expect(formatClock(s.indicatedSeconds)).toBe('10:09:00');
  });

  it('3600 s: 18,000 releases, +360 / +30 degrees', () => {
    const m = new Mechanism();
    const a = handAngles(m.snapshot().q);
    for (let i = 0; i < 3600 * 60; i++) m.advance(1 / 60);
    const s = m.snapshot();
    const b = handAngles(s.q);
    expect(s.releases).toBe(18_000);
    expect(Math.abs(b.minute - a.minute - 360)).toBeLessThan(DEG_TOL);
    expect(Math.abs(b.hour - a.hour - 30)).toBeLessThan(DEG_TOL);
    expect(formatClock(s.indicatedSeconds)).toBe('11:08:00');
  });
});

describe('M03 signed transmission', () => {
  it('matches the contracted displacement per release', () => {
    expect(DEG_PER_RELEASE.barrel).toBeCloseTo(-0.0025, 12);
    expect(DEG_PER_RELEASE.centre).toBeCloseTo(0.02, 12);
    expect(DEG_PER_RELEASE.third).toBeCloseTo(-0.16, 12);
    expect(DEG_PER_RELEASE.fourth).toBeCloseTo(1.2, 12);
    expect(DEG_PER_RELEASE.escape).toBeCloseTo(-12, 12);
    expect(DEG_PER_RELEASE.hourWheel).toBeCloseTo(1 / 600, 12);
    expect(DEG_PER_RELEASE.minuteWheel).toBeCloseTo(-0.02 / 3, 12);
  });

  it('holds driven = -driver x teeth ratio for every mesh, throughout a release', () => {
    const m = new Mechanism();
    let prev = trainAngles(m.snapshot().q);
    for (let i = 0; i < 400; i++) {
      m.advance(0.002);
      const now = trainAngles(m.snapshot().q);
      for (const mesh of MESHES) {
        const driver = now[mesh.driver] - prev[mesh.driver];
        const driven = now[mesh.driven] - prev[mesh.driven];
        expect(Math.abs(driven + (driver * mesh.driverTeeth) / mesh.drivenTeeth)).toBeLessThan(DEG_TOL);
      }
      prev = now;
    }
  });

  it('gives the contracted mean periods', () => {
    const period = (d: number) => 360 / Math.abs(d) / 5;
    expect(period(DEG_PER_RELEASE.barrel)).toBeCloseTo(8 * 3600, 6);
    expect(period(DEG_PER_RELEASE.centre)).toBeCloseTo(3600, 6);
    expect(period(DEG_PER_RELEASE.third)).toBeCloseTo(450, 6);
    expect(period(DEG_PER_RELEASE.fourth)).toBeCloseTo(60, 6);
    expect(period(DEG_PER_RELEASE.escape)).toBeCloseTo(6, 6);
  });

  it('never moves the train while locked or in free swing', () => {
    const m = new Mechanism();
    let prev = m.snapshot();
    for (let i = 0; i < 4000; i++) {
      m.advance(0.00037);
      const s = m.snapshot();
      const bothHeld =
        s.cycle === prev.cycle && ((s.u >= 0.15 && prev.u >= 0.15) || (s.u <= 0.04 && prev.u <= 0.04));
      if (bothHeld) expect(s.q).toBe(prev.q);
      expect(s.q).toBeGreaterThanOrEqual(prev.q);
      prev = s;
    }
  });
});

describe('M04 phase order and single commit', () => {
  it('orders the phases on both sides and commits once per beat', () => {
    const m = new Mechanism();
    const order: string[] = [];
    let commits = 0;
    m.on((e) => e.type === 'release' && commits++);
    m.stepPhase(); // leaves the baseline free swing
    for (let beat = 0; beat < 4; beat++) {
      const before = commits;
      const pallet = m.snapshot().activePallet;
      for (let i = 0; i < 5; i++) {
        order.push(`${pallet}:${m.snapshot().phase}`);
        m.stepPhase();
      }
      expect(commits - before).toBe(1);
    }
    const seq = ['unlock', 'impulse', 'drop', 'bank', 'free'];
    const expected = ['exit', 'entry', 'exit', 'entry'].flatMap((p) => seq.map((x) => `${p}:${x}`));
    expect(order).toEqual(expected);
  });

  it('does not duplicate a commit across pause, resume or stepping at the boundary', () => {
    const m = new Mechanism();
    for (let i = 0; i < 4; i++) m.stepPhase(); // free, unlock, impulse, drop -> commit
    expect(m.snapshot().u).toBe(0.15);
    expect(m.snapshot().releases).toBe(1);
    m.play();
    m.pause();
    m.play();
    m.advance(1e-9);
    expect(m.snapshot().releases).toBe(1);
  });

  it('does not switch the active pallet part-way through a release', () => {
    const m = new Mechanism();
    let prev = m.snapshot();
    for (let i = 0; i < 3000; i++) {
      m.advance(0.0009);
      const s = m.snapshot();
      if (s.activePallet !== prev.activePallet) expect(s.u).toBeLessThan(0.01);
      prev = s;
    }
  });
});

describe('interpolation and balance', () => {
  it('passes 0, 0.8 and 1 at the contracted positions', () => {
    const m = new Mechanism();
    m.stepPhase(); // u = 0
    m.stepPhase(); // u = .04
    expect(m.snapshot().q).toBe(0);
    m.stepPhase(); // u = .12
    expect(m.snapshot().q).toBeCloseTo(0.8, 12);
    m.stepPhase(); // u = .15
    expect(m.snapshot().q).toBeCloseTo(1, 12);
  });

  it('keeps the balance continuous across beat boundaries', () => {
    for (const c of [0, 1, 2, 3]) {
      expect(balancePhase(c, 1 - 1e-9)).toBeCloseTo(balancePhase(c + 1, 0), 7);
    }
  });

  it('keeps n equal to the committed part of q', () => {
    const m = new Mechanism();
    for (let i = 0; i < 5000; i++) {
      m.advance(0.0013);
      const s = m.snapshot();
      expect(Math.floor(s.q + 1e-9)).toBe(s.releases);
    }
  });
});

describe('M05 frame-rate independence', () => {
  const run = (chunks: (i: number) => number, total: number) => {
    const m = new Mechanism();
    let t = 0;
    for (let i = 0; t < total; i++) {
      const dt = Math.min(chunks(i), total - t);
      m.advance(dt);
      t += dt;
      if (total - t < 1e-12) break;
    }
    return m.snapshot();
  };

  it('agrees at 30, 60, 120 fps, irregular chunks and one analytic jump', () => {
    const total = 37.123;
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const ref = run(() => 1 / 60, total);
    const others = [
      run(() => 1 / 30, total),
      run(() => 1 / 120, total),
      run(() => 0.0005 + rand() * 0.3, total),
      run(() => total, total),
    ];
    for (const s of others) {
      expect(comparable(s)).toEqual(comparable(ref));
      expect(Math.abs(s.u - ref.u)).toBeLessThan(1e-7);
      expect(Math.abs(s.q - ref.q)).toBeLessThan(1e-6);
    }
  });

  it('advances one simulated second in four wall seconds at 0.25x', () => {
    const m = new Mechanism();
    m.setSpeed(0.25);
    for (let i = 0; i < 240; i++) m.tickWall(1 / 60);
    const s = m.snapshot();
    expect(s.simTime).toBeCloseTo(1, 9);
    expect(s.releases).toBe(5);
  });
});

describe('M06 pause and reset', () => {
  it('freezes the exact state while paused', () => {
    const m = new Mechanism();
    m.advance(0.2173);
    m.pause();
    const a = m.snapshot();
    for (let i = 0; i < 100; i++) m.tickWall(0.016);
    expect(m.snapshot()).toEqual(a);
  });

  it('returns immutable snapshots', () => {
    const s = new Mechanism().snapshot();
    expect(() => {
      (s as { u: number }).u = 0.5;
    }).toThrow();
  });

  it('restores every default', () => {
    const m = new Mechanism();
    const fresh = m.snapshot();
    m.setSpeed(0.1);
    m.advance(12.34);
    m.wind();
    m.hold();
    m.nearDepletion();
    m.stepPhase();
    m.reset();
    expect(m.snapshot()).toEqual(fresh);
  });
});

describe('M07 reserve, winding and depletion', () => {
  it('near-depletion permits exactly five more releases and keeps the time', () => {
    const m = new Mechanism();
    m.advance(3);
    const before = m.snapshot();
    m.nearDepletion();
    expect(m.snapshot().reserve).toBe(5);
    expect(m.snapshot().q).toBe(before.q);
    const events: MechanismEvent[] = [];
    m.on((e) => events.push(e));
    m.advance(60);
    const s = m.snapshot();
    expect(s.releases - before.releases).toBe(5);
    expect(s.status).toBe('depleted');
    expect(s.reserve).toBe(0);
    expect(s.u).toBe(0.18);
    expect(events.filter((e) => e.type === 'depleted')).toHaveLength(1);
    m.advance(60);
    expect(m.snapshot().q).toBe(s.q);
  });

  it('queues the preset when requested mid-release, then grants exactly five', () => {
    const m = new Mechanism();
    m.stepPhase();
    m.stepPhase(); // u = .04, impulse about to start
    m.nearDepletion();
    expect(m.snapshot().pendingNearDepletion).toBe(true);
    expect(m.snapshot().reserve).toBe(RESERVE_INITIAL);
    m.play();
    m.advance(60);
    expect(m.snapshot().releases).toBe(1 + 5);
    expect(m.snapshot().status).toBe('depleted');
  });

  it('winding adds budget without moving the train, and clamps at the maximum', () => {
    const m = new Mechanism();
    m.advance(1.37);
    const a = m.snapshot();
    expect(m.wind()).toBe(true);
    const b = m.snapshot();
    expect(b.reserve - a.reserve).toBe(WIND_STEP);
    expect([b.q, b.u, b.cycle, b.releases]).toEqual([a.q, a.u, a.cycle, a.releases]);
    for (let i = 0; i < 10; i++) m.wind();
    expect(m.snapshot().reserve).toBe(RESERVE_MAX);
    const turns = m.snapshot().arborTurns;
    expect(m.wind()).toBe(false);
    expect(m.snapshot().arborTurns).toBe(turns);
  });

  it('needs an explicit restart after depletion and resumes on the correct side', () => {
    const m = new Mechanism();
    m.nearDepletion();
    m.advance(60);
    expect(m.restart()).toBe(false);
    m.wind();
    m.advance(5);
    const held = m.snapshot();
    expect(held.status).toBe('depleted');
    expect(held.releases).toBe(5);
    const expected = held.nextPallet;
    expect(m.restart()).toBe(true);
    const pallets: string[] = [];
    m.on((e) => e.type === 'release' && pallets.push(e.pallet));
    m.advance(0.2);
    expect(pallets).toEqual([expected]);
    expect(m.snapshot().releases).toBe(6);
  });

  it('blocks winding during inspection except at a safe lock', () => {
    const m = new Mechanism();
    m.stepPhase();
    expect(m.snapshot().canWind).toBe(false);
    expect(m.wind()).toBe(false);
    for (let i = 0; i < 4; i++) m.stepPhase();
    expect(m.snapshot().phase).toBe('free');
    expect(m.wind()).toBe(true);
  });

  it('cannot release during inspection once depleted', () => {
    const m = new Mechanism();
    m.nearDepletion();
    m.advance(60);
    expect(m.stepPhase()).toBe(false);
    expect(m.snapshot().releases).toBe(5);
  });
});

describe('M08 hold versus pause', () => {
  it('settles at the next safe lock and makes no further release', () => {
    const m = new Mechanism();
    m.stepPhase();
    m.stepPhase();
    m.play();
    m.hold();
    expect(m.snapshot().status).toBe('stop-requested');
    m.advance(10);
    const s = m.snapshot();
    expect(s.status).toBe('stopped');
    expect(s.u).toBe(0.18);
    expect(s.releases).toBe(1);
    expect(s.simTime).toBeGreaterThan(s.runTime + 9);
  });

  it('holds at once when already at a safe lock', () => {
    const m = new Mechanism();
    m.advance(0.03);
    const u = m.snapshot().u;
    m.hold();
    expect(m.snapshot().status).toBe('stopped');
    m.advance(3);
    expect(m.snapshot().u).toBe(u);
    expect(m.restart()).toBe(true);
    m.advance(0.2);
    expect(m.snapshot().releases).toBe(1);
  });

  it('does not move a paused mechanism just because a hold is pending', () => {
    const m = new Mechanism();
    m.stepPhase();
    m.hold();
    const a = m.snapshot();
    m.tickWall(1);
    expect(m.snapshot()).toEqual(a);
    for (let i = 0; i < 4; i++) m.stepPhase();
    expect(m.snapshot().status).toBe('stopped');
    expect(m.stepPhase()).toBe(false);
  });

  it('splits an animated phase step without changing its outcome', () => {
    const a = new Mechanism();
    const b = new Mechanism();
    for (let i = 0; i < 11; i++) {
      a.stepPhase();
      while (!b.inspectTowardsBoundary(0.0017)) {
        /* keep going */
      }
    }
    expect(comparable(a.snapshot())).toEqual(comparable(b.snapshot()));
    expect(a.snapshot().u).toBe(b.snapshot().u);
  });
});
