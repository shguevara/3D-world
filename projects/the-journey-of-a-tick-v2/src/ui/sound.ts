import type { Pallet } from '../core/mechanism';

/**
 * Synthesised tick. It listens to release events, so it can never run ahead of or behind
 * the mechanism, and it is silent unless the visitor turns it on.
 */
export class TickSound {
  private ctx: AudioContext | null = null;
  private noise: AudioBuffer | null = null;
  enabled = false;

  setEnabled(on: boolean): void {
    this.enabled = on;
    if (!on) {
      void this.ctx?.suspend();
      return;
    }
    this.ctx ??= new AudioContext();
    void this.ctx.resume();
    if (!this.noise) {
      const n = Math.floor(this.ctx.sampleRate * 0.05);
      this.noise = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      let seed = 7;
      for (let i = 0; i < n; i++) {
        seed = (seed * 16807) % 2147483647;
        d[i] = (seed / 2147483647) * 2 - 1;
      }
    }
  }

  release(pallet: Pallet): void {
    const c = this.ctx;
    if (!this.enabled || !c || !this.noise || c.state !== 'running') return;
    const t = c.currentTime;
    // Unlock, impulse and lock are heard as three very short clicks.
    for (const [at, gain] of [[0, 0.05], [0.007, 0.09], [0.015, 0.14]] as const) {
      const src = c.createBufferSource();
      src.buffer = this.noise;
      const f = c.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = pallet === 'entry' ? 4300 : 3700;
      f.Q.value = 2.4;
      const g = c.createGain();
      g.gain.setValueAtTime(gain, t + at);
      g.gain.exponentialRampToValueAtTime(0.0004, t + at + 0.022);
      src.connect(f).connect(g).connect(c.destination);
      src.start(t + at, 0, 0.03);
    }
  }
}
