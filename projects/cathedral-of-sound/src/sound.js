// All audio originates in periodic waves, sine partials and a synthesized room response.
'use strict';
function roomImpulse(ctx) {
  const sr = ctx.sampleRate,
    n = Math.round(sr * 4.65),
    buf = ctx.createBuffer(2, n, sr);
  const rng = randomSource(90219);
  for (let ch = 0; ch < 2; ch++) {
    const x = buf.getChannelData(ch);
    let dark = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const white = rng() * 2 - 1;
      dark = dark * 0.84 + white * 0.16;
      x[i] = (dark + 0.1 * white) * Math.exp(-1.35 * t) * smooth(0.034, 0.13, t);
    }
    for (const delay of [0.067, 0.139, 0.239, 0.418]) x[Math.floor((delay + ch * 0.023) * sr)] += 0.75;
  }
  return buf;
}
function timbre(c, id, f0, layer) {
  const a = new Float32Array(33),
    b = new Float32Array(33);
  const rng = randomSource(97 + id * 251 + layer * 37 + Math.round(f0));
  for (let i = 1; i <= 32; i++) {
    let f = f0 * i;
    const peak = (center, spread) => Math.exp(-(((f - center) / spread) ** 2));
    // Two moving choirs singing complementary open and closed vowels.
    let vol =
      (i === 1 ? 0.93 : 0.48 / i) +
      0.32 * peak(layer ? 675 : 410, 122) +
      0.155 * peak(layer ? 1130 : 875, 190) +
      0.046 * peak(2440, 335);
    if (id === 1)
      vol = ([0, 1, 0.29, 0.32, 0.12, 0.1, 0.048, 0.03, 0.05][i] || 0) * (layer && i % 2 === 0 ? 0.24 : 1);
    if (id === 2) vol = ([0, 1, 0.16, 0.053, 0.14, 0.024, 0.018, 0.061][i] || 0) * (layer && i > 1 ? 1.4 : 1);
    if (id === 3) vol = i === 1 ? 1 : (i % 2 ? 0.52 / i : 0.22 / i) * peak(layer ? 1100 : 460, 390);
    if (id === 4)
      vol =
        ([
          0, 1, 0.51, 0.29, 0.23, 0.085, 0.078, 0.043, 0.105, 0.037, 0.037, 0.022, 0.038, 0.015, 0.006, 0.015,
          0.021,
        ][i] || 0) * (layer && i % 2 ? 0.76 : 1);
    vol *= 1 - smooth(2800, 4700, f);
    const phase = rng() * TAU;
    a[i] = vol * Math.cos(phase);
    b[i] = vol * Math.sin(phase);
  }
  return c.createPeriodicWave(a, b);
}
// Equal-power stereo. Emitters feeding the same resonator share one pair of
// output gains. Narrow direct fields sit inside a wider reverberant bed.
function spatialMap(cam, s) {
  const map = Array.from({ length: 8 }, () => ({
    level: 0,
    lateral: 0,
    high: 0,
    near: 0,
    columnPan: 0,
    direct: 0,
  }));
  const right = [Math.cos(cam.yaw), Math.sin(cam.yaw)];
  function source(v, x, y, z, r, amount, high) {
    const a = map[v],
      dx = x - cam.x,
      dy = y - cam.y,
      dz = z - cam.z;
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const level = amount / (1 + (d / r) ** 2) ** 1.57;
    const pan = (right[0] * dx + right[1] * dz) / (d + 1);
    a.lateral += level * pan;
    a.level += level;
    if (high) a.high += level;
    else {
      a.near = Math.max(a.near, level);
      // When two ranks share a pitch, favour the one the listener faces.
      const forward = (right[1] * dx - right[0] * dz) / (d + 1);
      const direct = level * (0.11 + 0.89 * smooth(-0.7, 0.74, forward));
      a.direct += direct;
      a.columnPan += direct * pan;
    }
  }
  for (let j = 0; j < bays.length; j++) {
    const z = bays[j];
    for (const side of [-1, 1]) {
      const v = pillarVoice(j, side);
      source(v, s.span * side, 3, z, 10, 1.25, false);
      source(v, s.span * side * 2.11, 3, z, 11, 1.1, false);
      source((v + 2) % 8, s.span * side, 19, z - 17.5, 21, 0.69, true);
    }
    source((j + 3) % 8, 0, 24, z - 10, 25, 1.08, true);
  }
  source(7, 0, 27, -27, 34, 2, true);
  return map;
}
// Articulate the existing fundamental and octave in the direction of their
// columns. Schedule a full bar ahead, so long frames cannot delay an attack.
class ChoirAccent {
  constructor(c, i, fundamental, octave, output) {
    this.index = i;
    const overtone = c.createGain();
    overtone.gain.value = 0.26;
    const entry = c.createGain(),
      pan = c.createStereoPanner();
    fundamental.connect(entry);
    octave.connect(overtone).connect(entry);
    entry.connect(pan).connect(output);
    this.gain = entry.gain;
    this.gain.value = 0;
    this.pan = pan.pan;
    this.origin = null;
    this.until = -Infinity;
  }
  schedule(seconds, at, location, paused) {
    const param = this.gain;
    const direction = location.columnPan / (location.direct + 0.00018);
    this.pan.setTargetAtTime(clamp(1.07 * direction, -0.91, 0.91), at, 0.048);
    const origin = at - seconds;
    const reset = this.origin === null || Math.abs(origin - this.origin) > 0.001;
    if (reset || paused) {
      if (this.origin !== null) {
        if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(at);
        else {
          param.cancelScheduledValues(at);
          param.setValueAtTime(param.value, at);
        }
      }
      if (paused) {
        if (this.origin !== null) param.linearRampToValueAtTime(0, at + 0.012);
        this.origin = null;
        return;
      }
      this.origin = origin;
      const current = choirNote(this.index, seconds);
      this.until = current.onset;
      // When seeking into a held syllable, rejoin its tail without re-attacking.
      const fade = Math.min(0.012, (current.onset + scores[0].metre - seconds) / 2);
      const level = current.strength * articulation(current.age + fade);
      param.linearRampToValueAtTime(level, at + fade);
      this.automate(current, current.age + fade);
    }
    while (this.until < seconds) {
      this.until += scores[0].metre;
      this.automate(choirNote(this.index, this.until), -1);
    }
  }
  automate(note, after) {
    for (const [age, level] of syllable) {
      if (age <= after) continue;
      const time = this.origin + note.onset + age;
      if (age === 0) this.gain.setValueAtTime(0, time);
      else this.gain.linearRampToValueAtTime(note.strength * level, time);
    }
  }
}
class ChoirBank {
  constructor(c, id, dry, room, at) {
    this.id = id;
    this.ctx = c;
    this.s = scores[id];
    this.sources = [];
    this.main = c.createGain();
    this.main.gain.value = 0;
    const send = c.createGain();
    send.gain.value = [0.65, 0.39, 0.63, 0.91, 0.72][id];
    this.main.connect(dry);
    this.main.connect(send).connect(room);
    this.send = send;
    this.ranks = this.s.ratios.map((r, i) => {
      const hz = this.s.root * r,
        pan = c.createStereoPanner();
      pan.connect(this.main);
      const body = c.createGain();
      body.gain.value = 0;
      body.connect(pan);
      function tone(f, mix, out, wave) {
        const osc = c.createOscillator(),
          gain = c.createGain();
        if (wave) osc.setPeriodicWave(wave);
        osc.frequency.value = f;
        gain.gain.value = mix;
        osc.connect(gain).connect(out);
        osc.start(at);
        return { osc, gain: gain.gain };
      }
      const a = tone(hz, 0.59, body, timbre(c, id, hz, 0));
      const b = tone(
        hz * [1, i === 0 ? 2 : i === 1 ? 1 : 0.5, 2.003, 1.002, 2][id],
        0.28,
        body,
        timbre(c, id, hz, 1),
      );
      const upper = tone(hz * [2, 3, 3.012, 1.5, 4][id], 0, pan);
      const glint = tone(hz * [4, 4, 5.405, 4, 3][id], 0, pan);
      this.sources.push(a.osc, b.osc, upper.osc, glint.osc);
      const accent = id === 0 ? new ChoirAccent(c, i, a.osc, upper.osc, this.main) : null;
      return { a, b, upper, glint, accent, hz, body: body.gain, pan: pan.pan };
    });
  }
  update(f, cam, at, paused) {
    const { id, w, field, sync, bloom, voices, seconds: t, breath } = f,
      loc = spatialMap(cam, this.s);
    const set = (p, value, ramp = 0.09) => p.setTargetAtTime(value, at, ramp);
    set(this.main.gain, w * [0.129, 0.116, 0.103, 0.109, 0.104][id], 0.23);
    for (let i = 0; i < 8; i++) {
      const { pan, body, a, b, upper, glint, accent } = this.ranks[i],
        l = loc[i];
      if (accent) accent.schedule(t, at, l, paused);
      const level = voices[i * 4],
        phase = voices[i * 4 + 1],
        drift = voices[i * 4 + 3];
      const direction = l.lateral / (l.level + 0.12);
      const distance = clamp(l.near),
        sky = clamp(l.high);
      const width = [0.27, 0.12, 0.43, 0.61, 0.18][id] * Math.sin(phase * 0.36 + 2.4 * i);
      set(pan, clamp(width + 0.86 * direction, -0.92, 0.92), 0.065);
      const driftCents = drift * 6.1,
        trem = 0.51 + 0.45 * Math.sin(phase * 0.52 + i);
      const life = [1.1, 0.09, 0.08, 0.14, 0.07][id] * Math.sin(t * (28 + i * 0.35) + i * 0.8);
      set(a.osc.detune, driftCents - 1.62 + life, 0.034);
      set(b.osc.detune, driftCents + 2.4 - life * 0.62, 0.047);
      set(upper.osc.detune, driftCents * 0.44 - 1.2);
      set(glint.osc.detune, driftCents * 0.32 + 1.6);
      set(b.gain, 0.16 + 0.26 * trem + 0.21 * bloom);
      const root = i === 0 ? 1.27 : 1;
      const pressure = level * (0.56 + 0.25 * field + 0.2 * sync) + 0.13 * distance * field;
      const roll = (1 + Math.cos(phase * 0.74 - i * 0.834)) * 0.5;
      let gain = pressure * root * (0.87 + 0.74 * distance + 0.21 * sky);
      let halo = pressure * (0.074 + 0.26 * distance + 0.18 * sky + 0.113 * bloom) * (0.43 + 0.57 * roll);
      let tint = pressure * (0.062 * sky + 0.128 * distance + 0.056 * sync) * roll ** 4;
      let attack = 0.17;
      if (id === 1) {
        const swell = 0.5 + 0.5 * Math.cos(phase * 0.67 + i * 0.26);
        gain *= (i < 3 ? 1.27 : 0.78) * (0.77 + 0.32 * swell);
        set(b.gain, 0.25 + 0.33 * swell + 0.22 * bloom);
        halo *= 0.74 * swell;
        tint *= 0.4;
        attack = 0.43;
      } else if (id === 2) {
        // Successive strikes in a non-linear pitch order, with faster upper decays.
        const order = [0, 4, 2, 6, 1, 5, 3, 7][i];
        const since = (t + 18 - order * 2.25) % 18;
        const strike = (1 - Math.exp(-28 * since)) * Math.exp(-since * 0.57);
        const pluck = (0.16 * field + 0.93 * pressure) * strike;
        gain = gain * (i < 2 ? 0.65 : 0.41) + pluck * 1.74;
        set(b.gain, 0.17 + 0.39 * strike, 0.035);
        halo = halo * 0.42 + pluck * 0.42;
        tint = tint * 0.35 + pluck * 0.17 * Math.exp(-since * 1.7);
        attack = 0.027;
      } else if (id === 3) {
        const orbit = 0.5 + 0.5 * Math.cos(phase * 0.63 + i * 1.9);
        gain *= 0.48 + 0.57 * orbit;
        halo *= 0.28;
        tint += pressure * orbit ** 6 * 0.112;
        set(b.gain, 0.24 + 0.24 * roll);
        set(b.osc.detune, -driftCents + 2.4 * Math.sin(phase * 0.75));
        attack = 0.35;
      } else if (id === 4) {
        const stop = smooth(30 + i * 7, 68 + i * 6, f.t) * (1 - smooth(148, 172, f.t));
        gain *= 1.09;
        set(b.gain, 0.12 + 0.47 * stop + 0.11 * bloom);
        halo *= 0.97 * stop;
        tint += pressure * stop * 0.087;
        attack = 0.11;
      }
      set(body, gain, attack);
      set(upper.gain, halo, attack * 0.7);
      set(glint.gain, tint, attack * 0.66);
    }
  }
  release(at) {
    this.main.gain.setTargetAtTime(0, at, 0.06);
    for (const voice of this.sources) voice.stop(at + 0.6);
    this.sources[0].onended = () => {
      this.send.disconnect();
      this.main.disconnect();
    };
  }
}
class Instrument {
  constructor(c) {
    this.ctx = c;
    this.banks = new Map();
    this.mix = c.createGain();
    this.mix.gain.value = 0;
    this.room = c.createConvolver();
    this.room.buffer = roomImpulse(c);
    const wet = c.createGain();
    wet.gain.value = 1.28;
    this.room.connect(wet).connect(this.mix);
    // Smooth ceiling. This limits digital peak level, not device loudness.
    const ceiling = c.createWaveShaper();
    ceiling.curve = Float32Array.from({ length: 4097 }, (_, i) => 0.56 * Math.tanh((i / 2048 - 1) / 0.56));
    this.mix.connect(ceiling).connect(c.destination);
  }
  volume(amount, at = this.ctx.currentTime) {
    this.mix.gain.setTargetAtTime(clamp(amount), at, 0.065);
  }
  update(fields, cam, at = this.ctx.currentTime, paused = false) {
    for (const f of fields) {
      if (!this.banks.has(f.id)) this.banks.set(f.id, new ChoirBank(this.ctx, f.id, this.mix, this.room, at));
      this.banks.get(f.id).update(f, cam, at, paused);
    }
    for (const [id, bank] of this.banks)
      if (!fields.some((f) => f.id === id)) {
        bank.release(at);
        this.banks.delete(id);
      }
  }
}
