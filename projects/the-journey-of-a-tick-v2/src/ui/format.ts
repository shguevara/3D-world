import { BEATS_PER_HOUR, BEATS_PER_SECOND, DEG_PER_RELEASE, PHASES, type ArborId, type PhaseId } from '../core/constants';
import { palletOf, type Pallet, type Snapshot } from '../core/mechanism';

const nf = new Intl.NumberFormat('en-US');
export const int = (n: number): string => nf.format(n);

export function reserveText(s: Snapshot): string {
  const pct = s.reserveRatio * 100;
  if (s.reserve === 0) return 'Empty (0%)';
  if (s.reserve <= 60 * BEATS_PER_SECOND) return `${int(s.reserve)} ${s.reserve === 1 ? 'release' : 'releases'} left`;
  const hours = s.reserve / BEATS_PER_HOUR;
  return `≈ ${hours >= 10 ? Math.round(hours) : hours.toFixed(1)} h (${Math.round(pct)}%)`;
}

export function duration(seconds: number): string {
  const t = Math.max(0, seconds);
  if (t < 60) return `${t.toFixed(1)} s`;
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  if (m < 60) return `${m} min ${String(s).padStart(2, '0')} s`;
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`;
}

/** Model time for one revolution of an arbor at the nominal rate. */
export function period(id: ArborId): string {
  const seconds = 360 / Math.abs(DEG_PER_RELEASE[id]) / BEATS_PER_SECOND;
  if (seconds >= 3600) return `${+(seconds / 3600).toFixed(2)} h`;
  if (seconds > 60) return `${+(seconds / 60).toFixed(2)} min`;
  return `${+seconds.toFixed(2)} s`;
}

export const directionOf = (id: ArborId): 'clockwise' | 'anticlockwise' => (DEG_PER_RELEASE[id] > 0 ? 'clockwise' : 'anticlockwise');

export interface PhaseView {
  /** Phase the visitor should read about: in inspection, the one that has just finished. */
  id: PhaseId;
  done: boolean;
  next: PhaseId;
  pallet: Pallet;
  other: Pallet;
}

export function phaseView(s: Snapshot): PhaseView {
  const order = PHASES.map((p) => p.id);
  const i = order.indexOf(s.phase);
  const atBoundary = s.transport === 'inspection' && s.phaseProgress < 1e-9;
  const back = atBoundary ? 1 : 0;
  const k = (i - back + order.length) % order.length;
  const cycle = atBoundary && i === 0 ? s.cycle - 1 : s.cycle;
  const even = ((cycle % 2) + 2) % 2;
  return { id: order[k]!, done: atBoundary, next: order[(k + 1) % order.length]!, pallet: palletOf(even), other: palletOf(even + 1) };
}

export function statusText(s: Snapshot): string {
  switch (s.status) {
    case 'depleted':
      return s.canRestart ? 'Wound again. Restart the watch.' : 'Run down. Wind it to continue.';
    case 'stopped':
      return 'Balance held. Train locked.';
    case 'stop-requested':
      return s.transport === 'playing' ? 'Stopping at the next lock' : 'Will stop at the next lock';
    case 'running':
      if (s.transport === 'paused') return 'Paused';
      if (s.transport === 'inspection') return 'Stepping by phase';
      return s.speed === 1 ? 'Running' : `Running at ${s.speed}×`;
  }
}

export const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
