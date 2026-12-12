// Cathedral of Sound · shared clock, score and field equations
'use strict';
const TAU = Math.PI * 2;
const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
const mix = (a, b, f) => a + (b - a) * f;
function smooth(lo, hi, x) {
  const f = clamp((x - lo) / (hi - lo));
  return f * f * (3 - 2 * f);
}
function randomSource(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
const phases = ['Latent Field', 'Awakening', 'Confluence', 'Revelation', 'Dissolution'];
const starts = [0, 25, 65, 115, 145, 180];
const phaseIndex = (t) => starts.slice(1).findIndex((end) => t < end);
const bays = [135, 100, 65, 30, -5, -40, -75, -110, -145];
const pillarVoice = (j, side) => (j * 3 + (side > 0 ? 2 : 0)) % 8;
const home = () => ({ x: 0, y: 1.68, z: 98, yaw: 0, pitch: 0.316 });
const scores = [
  {
    name: 'Celestial Choir',
    root: 73.416,
    ratios: [1, 1.5, 2, 2.5, 3, 10 / 3, 3.75, 4.5],
    // Each row voices a chord on eight nearly harmonic resonators.
    chords: ['98604100', '95308702', '86785600', '92495815', '98702976', '84897606', '78987807', '98888968'],
    metre: 15,
    pulse: 0.54,
    order: 12,
    span: 32,
    colors: [
      [0.128, 0.18, 1],
      [0.52, 0.27, 1],
      [0.75, 0.72, 1],
      [1, 0.428, 0.076],
      [1, 0.83, 0.44],
    ],
    air: [0.09, 0.068, 0.41],
    mist: [0.43, 0.32, 0.96],
  },
  {
    name: 'Primordial Resonance',
    root: 41.203,
    ratios: [1, 1.5, 2, 2.25, 3, 4, 4.5, 5],
    chords: ['98901400', '96809210', '95836101', '99706800', '97803204', '96900651', '98708902', '99904808'],
    metre: 20,
    pulse: 0.32,
    order: 8,
    span: 33,
    colors: [
      [0.4, 0.083, 0.024],
      [0.91, 0.227, 0.05],
      [1, 0.59, 0.22],
      [1, 0.36, 0.026],
      [1, 0.76, 0.31],
    ],
    air: [0.19, 0.043, 0.027],
    mist: [0.97, 0.28, 0.043],
  },
  {
    name: 'Crystal Harmonics',
    root: 98,
    ratios: [1, 1.5, 2, 2.25, 2.5, 3, 3.75, 5],
    chords: ['85603100', '87690705', '86749603', '78905852', '87388520', '86708487', '79950958', '88908995'],
    metre: 11.25,
    pulse: 0.75,
    order: 8,
    span: 31,
    colors: [
      [0.18, 0.32, 0.85],
      [0.11, 0.76, 1],
      [0.7, 0.73, 1],
      [0.57, 0.32, 1],
      [0.78, 1, 1],
    ],
    air: [0.072, 0.174, 0.38],
    mist: [0.245, 0.62, 0.89],
  },
  {
    name: 'Cosmic Drift',
    root: 55,
    ratios: [1, 1.5, 2, 2.25, 3, 10 / 3, 4, 4.5],
    chords: ['98404201', '78791405', '96715821', '78980560', '87648903', '86778605', '88808937', '87947868'],
    metre: 22.5,
    pulse: 0.29,
    order: 5,
    span: 34,
    colors: [
      [0.09, 0.12, 0.84],
      [0.38, 0.098, 0.97],
      [0.49, 0.65, 1],
      [0.013, 0.79, 0.81],
      [0.73, 0.96, 1],
    ],
    air: [0.036, 0.06, 0.44],
    mist: [0.099, 0.33, 0.92],
  },
  {
    name: 'Sacred Organ',
    root: 65.406,
    ratios: [1, 1.5, 2, 2.5, 3, 10 / 3, 4, 5],
    chords: ['95689000', '96700183', '60908950', '89095584', '75900991', '88968067', '78957936', '97899688'],
    metre: 12,
    pulse: 0.43,
    order: 16,
    span: 32,
    colors: [
      [0.44, 0.018, 0.102],
      [0.91, 0.086, 0.094],
      [1, 0.54, 0.21],
      [1, 0.57, 0.115],
      [1, 0.89, 0.59],
    ],
    air: [0.32, 0.018, 0.051],
    mist: [0.83, 0.156, 0.087],
  },
];
// Sound and light both sample this pure function. No simulation depends on FPS.
function scoreAt(id, seconds) {
  const s = scores[id],
    t = seconds % 180,
    cycle = Math.floor(seconds / 180);
  const field = smooth(21, 66, t) * (1 - smooth(151, 180, t));
  const arch = smooth(30, 77, t) * (1 - smooth(146, 178, t));
  const sync = smooth(57, 115, t) * (1 - smooth(145, 174, t));
  const bloom = smooth(89, 115, t) * (1 - smooth(145, 161, t));
  const crown = (0.425 * smooth(34, 61, t) + 0.575 * smooth(66, 114, t)) * (1 - smooth(145, 170, t));
  const beat = seconds * s.pulse + 0.17 * Math.sin(seconds * 0.12),
    breath = Math.sin(beat);
  const voices = new Float32Array(32);
  const measure = (t + 1.7) / s.metre,
    bar = Math.floor(measure);
  let energy = 0;
  for (let i = 0; i < 8; i++) {
    const r = s.ratios[i],
      octave = i / 7,
      offset = Math.sin(2.21 * cycle + i * 3.11);
    const a = (bar + cycle) % s.chords.length,
      b = (a + 1) % s.chords.length;
    const chord = mix(+s.chords[a][i], +s.chords[b][i], smooth(0.37 + 0.03 * i, 1, measure - bar)) / 9;
    // Detuned pressure fronts lock to a common breath at the summit.
    const drift = (1 - sync) * Math.sin(beat * (0.16 + 0.08 * r) + i * 2.4 + 0.55 * offset);
    const phase = beat + drift * 2.38;
    const gate =
      smooth(5 + 39 * octave, 39 + 52 * octave, t) *
      (1 - smooth(146 + (1 - octave) * 11, 180 - octave * 14, t));
    const harmony = [
      [1, 0.92, 0.93, 0.78, 0.84, 0.11, 0.45, 0.64],
      [1, 0.91, 0.88, 0.07, 0.85, 0.74, 0.21, 0.54],
      [1, 0.81, 0.78, 0.43, 0.67, 0.91, 0.57, 0.76],
      [1, 0.88, 0.79, 0.46, 0.64, 0.08, 0.93, 0.75],
      [1, 0.89, 0.95, 0.77, 0.92, 0.12, 0.96, 0.73],
    ][id];
    const level = mix(chord, harmony[i], bloom * 0.87);
    const amp =
      (0.04 + 0.96 * gate + 0.31 * (1 - gate) * (i < 2 ? 1 : 0)) *
      (0.05 + 0.95 * level) *
      (0.87 + 0.13 * Math.cos(phase));
    voices.set([amp, phase, r, drift], i * 4);
    energy += amp;
  }
  return {
    s,
    id,
    t,
    seconds,
    cycle,
    phase: phaseIndex(t),
    voices,
    field,
    arch,
    sync,
    bloom,
    crown,
    beat,
    breath,
    energy: energy / 8,
  };
}
// Choir entries are accents on the existing eight ranks. Offsets are in eighths
// of the bar. Sample the chord at the attack so its tail keeps its own strength.
const choirEntries = [6, 0, 2, 5, 1, 3.5, 7, 4];
const syllable = [
  [0, 0],
  [0.048, 1],
  [0.16, 0.89],
  [0.41, 0.64],
  [0.85, 0.43],
  [1.35, 0.26],
  [2.1, 0.105],
  [3, 0.025],
  [3.9, 0],
];
function choirNote(i, seconds) {
  const period = scores[0].metre;
  const offset = 0.5 + (choirEntries[i] * period) / 8;
  const onset = offset + Math.floor((seconds - offset) / period) * period;
  const age = seconds - onset;
  if (onset < 0) return { onset, age, strength: 0 };
  const f = scoreAt(0, onset);
  const level = f.voices[4 * i];
  const strength = clamp(Math.sqrt(level) * 1.14) * smooth(0.04, 0.14, level) * Math.sqrt(f.field);
  return { onset, age, strength };
}
function articulation(age) {
  if (age < 0) return 0;
  for (let k = 1; k < syllable.length; k++) {
    const [end, b] = syllable[k];
    if (age < end) {
      const [start, a] = syllable[k - 1];
      return mix(a, b, (age - start) / (end - start));
    }
  }
  return 0;
}
// A vec4 per voice for the GPU: age, launch strength, current gain and
// sympathetic response. Only octaves and perfect fifths reinforce one another.
function choirField(seconds) {
  const notes = new Float32Array(32);
  const { ratios } = scores[0];
  for (let i = 0; i < 8; i++) {
    const { age, strength } = choirNote(i, seconds);
    notes.set([age, strength, strength * articulation(age)], i * 4);
    const response = strength * articulation(age - 0.16);
    if (!response) continue;
    for (let j = 0; j < 8; j++) {
      if (i === j) continue;
      const interval = Math.max(ratios[j], ratios[i]) / Math.min(ratios[j], ratios[i]);
      if (Math.abs(interval - 2) < 0.01 || Math.abs(interval - 1.5) < 0.01) {
        notes[4 * j + 3] += response * (interval > 1.8 ? 0.37 : 0.23);
      }
    }
  }
  return notes;
}
function resonance(id, seconds) {
  const f = scoreAt(id, seconds);
  if (id === 0) f.notes = choirField(seconds);
  return f;
}
// Advance the score on the audio render clock. For the image, estimate which
// sample will leave the device at the next refresh. Never integrate that estimate.
class PlaybackClock {
  constructor() {
    this.reset(0);
  }
  reset(now) {
    this.wallTime = now;
    this.audioTime = null;
    this.wallDelta = 0;
  }
  elapsed(now, ctx) {
    const audio = ctx?.state === 'running' ? ctx.currentTime : null;
    this.wallDelta = Math.max(0, (now - this.wallTime) / 1000);
    const dt = audio !== null && this.audioTime !== null ? audio - this.audioTime : this.wallDelta;
    this.wallTime = now;
    this.audioTime = audio;
    return Math.max(0, dt);
  }
  presentationOffset(ctx, now, refresh) {
    if (this.audioTime === null || ctx?.state !== 'running') return 0;
    const stamp = ctx.getOutputTimestamp?.();
    const delay = (ctx.baseLatency || 0) + (ctx.outputLatency || 0);
    const audible =
      stamp?.contextTime > 0 && stamp.performanceTime > 0 && Math.abs(now - stamp.performanceTime) < 1000
        ? stamp.contextTime + (now - stamp.performanceTime) / 1000
        : ctx.currentTime - delay;
    return clamp(audible - this.audioTime, -1, 0.025) + refresh;
  }
}
// Each active score owns a clock. Retargeting interpolates from the exact audible mix.
class Journey {
  constructor() {
    this.target = 0;
    this.auto = false;
    this.morph = null;
    this.flow = 57;
    this.visited = new Set([0]);
    this.times = scores.map(() => 57);
    this.weights = scores.map((_, i) => +(i === 0));
  }
  select(id, manual = true) {
    if (manual) this.auto = false;
    if (id === this.target) return;
    let old = this.times[this.target] % 180;
    if (this.weights[id] === 0)
      this.times[id] =
        (Math.floor(this.times[id] / 180) + Number(this.visited.has(id))) * 180 +
        (manual ? clamp(old, 39, 106) : 25);
    this.visited.add(id);
    this.target = id;
    this.morph = { from: this.weights.slice(), age: 0, duration: 20 };
  }
  advance(dt, rate = 1, transitionTime = dt) {
    this.flow += dt * rate;
    for (let i = 0; i < scores.length; i++) if (this.weights[i] || i === this.target) this.times[i] += dt;
    if (this.morph) {
      const m = this.morph,
        f = smooth(0, 1, (m.age += transitionTime) / m.duration);
      for (let i = 0; i < scores.length; i++) this.weights[i] = mix(m.from[i], +(i === this.target), f);
      if (m.age >= m.duration) this.morph = null;
    }
    if (this.auto && !this.morph && this.times[this.target] % 180 >= 145) {
      this.select((this.target + 1) % scores.length, false);
    }
  }
  seek(t) {
    this.times[this.target] = 180 * Math.floor(this.times[this.target] / 180) + clamp(t, 0, 179.999);
  }
  fields(offset = 0) {
    const fields = [];
    for (let i = 0; i < this.weights.length; i++) {
      const w = this.weights[i];
      if (w > 0 || i === this.target)
        fields.push({ ...resonance(i, Math.max(0, this.times[i] + offset)), w, flow: this.flow });
    }
    return fields;
  }
}
