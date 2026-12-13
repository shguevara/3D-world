import {
  BEAT_PERIOD,
  BARREL_TURNS_FULL_RESERVE,
  IMPULSE_SHARE,
  INITIAL_INDICATED_SECONDS,
  NEAR_DEPLETION_UNITS,
  PHASES,
  RESERVE_INITIAL,
  RESERVE_MAX,
  U_COMMIT,
  U_DROP,
  U_IMPULSE,
  U_NEUTRAL,
  U_SAFE,
  WIND_STEP,
  type PhaseId,
  type Speed,
} from './constants';

/**
 * The single canonical mechanical state. No Three.js, no DOM, no wall clock.
 * Views read snapshots; only the methods below may change the mechanism.
 */

export type Transport = 'playing' | 'paused' | 'inspection';
export type Status = 'running' | 'stop-requested' | 'stopped' | 'depleted';
export type Pallet = 'entry' | 'exit';

export type MechanismEvent =
  | { type: 'release'; pallet: Pallet; n: number }
  | { type: 'releases'; count: number; n: number }
  | { type: 'stopped' }
  | { type: 'depleted' }
  | { type: 'near-depletion-applied' };

export interface Snapshot {
  /** Simulated transport time in seconds. Continues while the balance is held. */
  readonly simTime: number;
  /** Simulated time during which the mechanism was actually running. */
  readonly runTime: number;
  readonly transport: Transport;
  readonly status: Status;
  readonly speed: Speed;
  /** Beat-interval index. Parity changes only at u = 0, never mid-release. */
  readonly cycle: number;
  /** Position inside the beat interval, [0, 1). */
  readonly u: number;
  readonly phase: PhaseId;
  readonly phaseProgress: number;
  /** Completed releases since initialisation. Committed once per beat at u = 0.15. */
  readonly releases: number;
  /** Continuous cumulative train advance in equivalent releases, relative to baseline. */
  readonly q: number;
  /** Absolute unwrapped train coordinate (q plus the baseline offset of 1). */
  readonly qAbs: number;
  /** Pallet that unlocks during this beat interval. */
  readonly activePallet: Pallet;
  /** Pallet that will perform the next uncommitted release. */
  readonly nextPallet: Pallet;
  /** Pallet currently holding a tooth, or null while a tooth is passing. */
  readonly lockedOn: Pallet | null;
  readonly atSafeLock: boolean;
  /** Normalised balance displacement, -1..1. */
  readonly balance: number;
  readonly reserve: number;
  readonly reserveRatio: number;
  /** Cumulative winding-arbor rotation in turns (illustrative). */
  readonly arborTurns: number;
  readonly pendingNearDepletion: boolean;
  readonly indicatedSeconds: number;
  readonly canWind: boolean;
  readonly canRestart: boolean;
  readonly canStep: boolean;
}

const EPS = 1e-12;

export const palletOf = (cycle: number): Pallet => (cycle % 2 === 0 ? 'entry' : 'exit');

/** Share of the current increment completed at beat position u. Monotone, 0..1. */
export function increment(u: number): number {
  if (u <= U_IMPULSE) return 0;
  if (u < U_DROP) return (IMPULSE_SHARE * (u - U_IMPULSE)) / (U_DROP - U_IMPULSE);
  if (u < U_COMMIT) return IMPULSE_SHARE + ((1 - IMPULSE_SHARE) * (u - U_DROP)) / (U_COMMIT - U_DROP);
  return 1;
}

/** Continuous across beat boundaries: the sign flip cancels the half-period shift. */
export function balancePhase(cycle: number, u: number): number {
  const sign = cycle % 2 === 0 ? 1 : -1;
  return sign * Math.sin(Math.PI * (u - U_NEUTRAL));
}

export function phaseAt(u: number): { id: PhaseId; progress: number } {
  for (const p of PHASES) {
    if (u < p.end - EPS) return { id: p.id, progress: Math.max(0, (u - p.start) / (p.end - p.start)) };
  }
  return { id: 'free', progress: 1 };
}

const BOUNDARIES = [U_IMPULSE, U_DROP, U_COMMIT, U_SAFE, 1];

function nextBoundary(u: number): number {
  for (const b of BOUNDARIES) if (b > u + EPS) return b;
  return 1;
}

export class Mechanism {
  private simTime = 0;
  private runTime = 0;
  private transport: Transport = 'playing';
  private status: Status = 'running';
  private speed: Speed = 1;
  private cycle = 0;
  private u = U_SAFE;
  private releases = 0;
  private reserve = RESERVE_INITIAL;
  private arborTurns = 0;
  private pendingNearDepletion = false;
  private listeners = new Set<(e: MechanismEvent) => void>();

  on(fn: (e: MechanismEvent) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(e: MechanismEvent): void {
    for (const fn of this.listeners) fn(e);
  }

  // ---- time ---------------------------------------------------------------

  /** Advance from an elapsed wall-clock interval. Only moves while playing. */
  tickWall(wallSeconds: number): void {
    if (this.transport !== 'playing' || !(wallSeconds > 0)) return;
    this.advance(wallSeconds * this.speed);
  }

  /** Advance simulated time directly. Each crossed event is processed exactly once. */
  advance(simSeconds: number): void {
    if (!(simSeconds > 0)) return;
    this.simTime += simSeconds;
    this.run(simSeconds / BEAT_PERIOD);
  }

  private get isRunning(): boolean {
    return this.status === 'running' || this.status === 'stop-requested';
  }

  private run(beats: number): void {
    let rem = beats;
    while (rem > 0 && this.isRunning) {
      // Whole beats are equivalent whatever the starting phase: one commit each, same u,
      // parity shifts by the count. Batch them, always leaving the last unit of reserve
      // and any pending request to the ordinary event path.
      if (rem >= 2 && this.status === 'running' && !this.pendingNearDepletion && this.reserve > 2) {
        const whole = Math.min(Math.floor(rem), this.reserve - 1);
        this.cycle += whole;
        this.releases += whole;
        this.reserve -= whole;
        this.runTime += whole * BEAT_PERIOD;
        rem -= whole;
        this.emit({ type: 'releases', count: whole, n: this.releases });
        continue;
      }
      const b = nextBoundary(this.u);
      const dist = b - this.u;
      if (rem < dist - EPS) {
        this.u += rem;
        this.runTime += rem * BEAT_PERIOD;
        return;
      }
      this.runTime += dist * BEAT_PERIOD;
      rem -= dist;
      this.u = b;
      this.cross(b);
    }
  }

  private cross(b: number): void {
    if (b === U_COMMIT) {
      this.releases += 1;
      this.reserve -= 1;
      this.emit({ type: 'release', pallet: palletOf(this.cycle), n: this.releases });
    } else if (b === U_SAFE) {
      if (this.pendingNearDepletion) this.applyNearDepletion();
      if (this.reserve <= 0) {
        this.reserve = 0;
        this.status = 'depleted';
        this.emit({ type: 'depleted' });
      } else if (this.status === 'stop-requested') {
        this.status = 'stopped';
        this.emit({ type: 'stopped' });
      }
    } else if (b === 1) {
      this.cycle += 1;
      this.u = 0;
    }
  }

  // ---- transport ----------------------------------------------------------

  play(): void {
    this.transport = 'playing';
  }

  pause(): void {
    if (this.transport === 'playing') this.transport = 'paused';
  }

  setSpeed(speed: Speed): void {
    this.speed = speed;
  }

  /** Simulated seconds left before the next phase boundary, or 0 if none can occur. */
  timeToBoundary(): number {
    return this.isRunning ? (nextBoundary(this.u) - this.u) * BEAT_PERIOD : 0;
  }

  /** Enter phase inspection without moving the mechanism. */
  beginInspection(): boolean {
    if (!this.isRunning) return false;
    this.transport = 'inspection';
    return true;
  }

  /**
   * Move towards the next phase boundary by at most `maxSimSeconds`, landing on it
   * exactly. Uses the ordinary event path. Returns true once the boundary is reached.
   */
  inspectTowardsBoundary(maxSimSeconds = Infinity): boolean {
    if (!this.beginInspection()) return true;
    const left = this.timeToBoundary();
    if (maxSimSeconds < left - EPS) {
      this.advance(maxSimSeconds);
      return false;
    }
    const target = nextBoundary(this.u);
    this.simTime += left;
    this.runTime += left;
    this.u = target;
    this.cross(target);
    return true;
  }

  /** Pause and advance to the next scheduled phase boundary. */
  stepPhase(): boolean {
    if (!this.isRunning) return false;
    return this.inspectTowardsBoundary();
  }

  // ---- mechanism ----------------------------------------------------------

  private get atSafeLock(): boolean {
    return this.u >= U_SAFE - EPS;
  }

  /** Idealised teaching control: settle at the next safe lock and stay there. */
  hold(): void {
    if (this.status !== 'running') return;
    if (this.atSafeLock) {
      this.status = 'stopped';
      this.emit({ type: 'stopped' });
    } else {
      this.status = 'stop-requested';
    }
  }

  restart(): boolean {
    if (this.status === 'stop-requested') {
      this.status = 'running';
      return true;
    }
    if ((this.status === 'stopped' || this.status === 'depleted') && this.reserve > 0) {
      this.status = 'running';
      return true;
    }
    return false;
  }

  canWind(): boolean {
    if (this.reserve >= RESERVE_MAX) return false;
    return !(this.transport === 'inspection' && !this.atSafeLock);
  }

  /** One illustrative gesture. Adds budget only; never touches u, q or the hands. */
  wind(): boolean {
    if (!this.canWind()) return false;
    const added = Math.min(WIND_STEP, RESERVE_MAX - this.reserve);
    this.reserve += added;
    this.arborTurns += (added / RESERVE_MAX) * BARREL_TURNS_FULL_RESERVE;
    return true;
  }

  /** Teaching preset: five releases left. Applied at a safe lock, queued otherwise. */
  nearDepletion(): void {
    if (this.atSafeLock) this.applyNearDepletion();
    else this.pendingNearDepletion = true;
  }

  private applyNearDepletion(): void {
    this.reserve = NEAR_DEPLETION_UNITS;
    this.pendingNearDepletion = false;
    this.emit({ type: 'near-depletion-applied' });
  }

  reset(): void {
    this.simTime = 0;
    this.runTime = 0;
    this.transport = 'playing';
    this.status = 'running';
    this.speed = 1;
    this.cycle = 0;
    this.u = U_SAFE;
    this.releases = 0;
    this.reserve = RESERVE_INITIAL;
    this.arborTurns = 0;
    this.pendingNearDepletion = false;
  }

  // ---- reading ------------------------------------------------------------

  snapshot(): Snapshot {
    const { cycle, u } = this;
    const { id, progress } = phaseAt(u);
    const active = palletOf(cycle);
    const opposite = palletOf(cycle + 1);
    const inc = increment(u);
    const qAbs = cycle + inc;
    const q = qAbs - 1;
    let lockedOn: Pallet | null = null;
    if (u <= U_IMPULSE + EPS) lockedOn = active;
    else if (u >= U_COMMIT - EPS) lockedOn = opposite;
    return Object.freeze({
      simTime: this.simTime,
      runTime: this.runTime,
      transport: this.transport,
      status: this.status,
      speed: this.speed,
      cycle,
      u,
      phase: id,
      phaseProgress: progress,
      releases: this.releases,
      q,
      qAbs,
      activePallet: active,
      nextPallet: u >= U_COMMIT - EPS ? opposite : active,
      lockedOn,
      atSafeLock: this.atSafeLock,
      balance: balancePhase(cycle, u),
      reserve: this.reserve,
      reserveRatio: this.reserve / RESERVE_MAX,
      arborTurns: this.arborTurns,
      pendingNearDepletion: this.pendingNearDepletion,
      indicatedSeconds: INITIAL_INDICATED_SECONDS + q / 5,
      canWind: this.canWind(),
      canRestart:
        this.status === 'stop-requested' ||
        ((this.status === 'stopped' || this.status === 'depleted') && this.reserve > 0),
      canStep: this.isRunning,
    });
  }
}
