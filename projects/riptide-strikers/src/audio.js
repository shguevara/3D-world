// All sources are synthesized locally. Sound starts only after user input.
export class Sound {
  constructor(prefs) {
    this.prefs = prefs
    this.beat = 0
    this.next = 0
    this.steps = 0
  }
  wake(destination = null) {
    if (!window.AudioContext || !this.prefs.sound) return
    if (!this.ctx) {
      const c = (this.ctx = destination?.context || new AudioContext())
      this.out = c.createGain()
      this.out.gain.value = 0.52
      const limiter = c.createDynamicsCompressor()
      this.out.connect(limiter)
      limiter.connect(destination || c.destination)
      this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)
      const samples = this.noise.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
  }
  sync() {
    if (this.out)
      this.out.gain.setTargetAtTime(this.prefs.sound ? 0.52 : 0, this.ctx.currentTime, 0.02)
  }
  tone(hz, end, life, volume = 0.18, type = 'sine', delay = 0) {
    const c = this.ctx
    if (!c || !this.prefs.sound) return
    const s = c.createOscillator(),
      env = c.createGain(),
      t = c.currentTime + delay
    s.type = type
    s.frequency.setValueAtTime(hz, t)
    s.frequency.exponentialRampToValueAtTime(end, t + life)
    env.gain.setValueAtTime(0.0001, t)
    env.gain.linearRampToValueAtTime(volume, t + 0.006)
    env.gain.exponentialRampToValueAtTime(0.0001, t + life)
    s.connect(env)
    env.connect(this.out)
    s.start(t)
    s.stop(t + life + 0.01)
  }
  hiss(hz, life, vol, delay = 0, attack = 0.006, up = false) {
    const c = this.ctx
    if (!c || !this.prefs.sound) return
    const s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      env = c.createGain()
    s.buffer = this.noise
    s.loop = true
    f.type = 'bandpass'
    f.Q.value = 0.75
    const t = c.currentTime + delay
    f.frequency.setValueAtTime(hz, t)
    f.frequency.exponentialRampToValueAtTime(hz * (up ? 3 : 0.42), t + life)
    env.gain.setValueAtTime(0.0001, t)
    env.gain.linearRampToValueAtTime(vol, t + attack)
    env.gain.exponentialRampToValueAtTime(0.0001, t + life)
    s.connect(f)
    f.connect(env)
    env.connect(this.out)
    s.start(t, Math.random())
    s.stop(t + life)
  }
  event(name) {
    const hit = (vol = 1) => {
      this.tone(163, 43, 0.21, 0.59 * vol)
      this.hiss(1800, 0.16, 0.4 * vol)
    }
    if (name === 'bankShot') {
      hit(0.82)
      this.tone(245, 735, 0.29, 0.2, 'triangle')
    }
    if (name === 'fireBank') {
      hit(1.1)
      for (let j = 0; j < 3; j++)
        this.tone(740 * (1 + 0.5 * j), 730 + 370 * j, 0.37, 0.13, 'sine', j * 0.038)
      this.hiss(1400, 0.66, 0.41, 0.02, 0.09, true)
    }
    if (name === 'lift') {
      for (const [i, f] of [247, 370, 494, 740, 988].entries())
        this.tone(f, f * 1.5, 0.3, 0.13, 'triangle', i * 0.085)
      this.hiss(315, 0.72, 0.31, 0.01, 0.32, true)
    }
    if (name === 'electric' || name === 'landing') {
      hit(1.15)
      this.tone(940, 119, 0.43, 0.24, 'triangle')
      this.hiss(3400, 0.54, 0.41)
    }
    if (name === 'champion') {
      for (const [i, f] of [
        392, 494, 587, 784, 0, 740, 784, 988, 1175, 988, 1175, 1568
      ].entries()) {
        if (!f) continue
        const dt = 0.73 + i * 0.118
        this.tone(f, f, i === 11 ? 1.3 : 0.41, 0.18, 'triangle', dt)
        this.tone(f * 0.5, f * 0.501, 0.59, 0.083, 'square', dt)
        if (i % 3 === 0) this.hiss(576, 1.27, 0.45, dt, 0.15, true)
      }
    }
    if (name === 'call' || name === 'prime') this.tone(550, 940, 0.18, 0.13)
    if (name === 'finish' || name === 'oneTwo' || name === 'replay') {
      this.tone(659, 784, 0.19, 0.19)
      this.tone(987, 1318, 0.3, 0.15, 'triangle', 0.082)
    }
    if (name === 'click') {
      this.tone(620, 900, 0.095, 0.13)
      this.tone(1070, 1420, 0.17, 0.1, 'sine', 0.055)
    }
    if (name === 'select') this.tone(495, 680, 0.1, 0.11)
    if (name === 'whistle') {
      this.tone(1650, 1790, 0.42, 0.16)
      this.tone(1680, 1810, 0.32, 0.11)
    }
    if (name === 'start') this.hiss(750, 1.3, 0.22, 0.05, 0.18, true)
    if (name === 'touch' || name === 'bounce') hit(0.29)
    if (name === 'shot' || name === 'pass' || name === 'lob') {
      hit(name === 'shot' ? 1 : 0.65)
      this.hiss(320, 0.22, 0.19, 0.02, 0.041, true)
    }
    if (['parry', 'bank', 'save', 'block', 'steal'].includes(name)) {
      hit(0.75)
      this.tone(610, 133, 0.15, 0.13, 'triangle')
    }
    if (['impact', 'clash', 'smash', 'crash'].includes(name)) {
      hit(1.23)
      this.tone(267, 51, 0.27, 0.18, 'triangle')
      this.hiss(1207, 0.41, 0.31)
    }
    if (name === 'slide' || name === 'dive') this.hiss(3600, 0.48, 0.22, 0.01, 0.055)
    if (name === 'volley') this.tone(820, 1650, 0.2, 0.26, 'triangle')
    if (name === 'post') this.tone(856, 650, 0.51, 0.32, 'triangle')
    if (name === 'tell') this.tone(600, 780, 0.12, 0.13, 'square')
    if (name === 'ride') {
      this.tone(382, 865, 0.28, 0.15)
      this.hiss(680, 0.57, 0.38, 0.01, 0.19, true)
      for (let i = 0; i < 4; i++)
        this.tone(260 + i * 110, 420 + i * 130, 0.21, 0.23, 'sine', 0.06 * i)
    }
    if (name === 'launch' || name === 'superwake') {
      hit(1.28)
      this.hiss(2400, 0.91, 0.34)
      this.tone(name === 'superwake' ? 1870 : 1080, 192, 0.54, 0.27, 'triangle')
    }
    if (name === 'Cyclone') {
      hit()
      this.hiss(390, 0.94, 0.65, 0.05, 0.21, true)
      for (let i = 0; i < 5; i++) this.tone(420 + i * 92, 270, 0.26, 0.22, 'triangle', 0.073 * i)
    }
    if (name === 'Skyfall') {
      hit()
      this.tone(340, 1960, 0.53, 0.31)
      this.tone(1640, 160, 0.43, 0.26, 'triangle', 0.22)
    }
    if (name === 'Breaker') {
      hit()
      this.tone(152, 32, 0.6, 0.39, 'sawtooth')
      for (let i = 0; i < 4; i++) this.hiss(600, 0.23, 0.38, 0.07 * i)
    }
    if (name === 'horn') {
      for (const f of [196, 247, 294]) this.tone(f, f * 0.98, 0.8, 0.2, 'triangle')
    }
    if (name === 'swell') {
      for (let i = 0; i < 4; i++) this.hiss(1400, 2, 0.29, i * 0.74, 0.47, i % 2 === 1)
    }
    if (['goal', 'end', 'extra'].includes(name)) {
      this.hiss(560, 2.83, 0.78, 0, 0.4, true)
      const tune = name === 'goal' ? [392, 523, 659, 784, 1047, 784, 1047] : [659, 587, 523, 784]
      tune.forEach((f, j) => {
        this.tone(f, f, 0.44, 0.26, 'triangle', j * 0.104)
        this.tone(f * 0.503, f * 0.5, 0.41, 0.13, 'square', j * 0.104)
      })
    }
  }
  play(g) {
    if (!this.ctx || !this.prefs.sound || g.phase !== 'play') return
    const now = this.ctx.currentTime
    const p = g.player
    const charge = Math.min(7, Math.floor(p.charge * 10))
    if (charge > this.lastCharge)
      this.tone(290 * 1.21 ** charge, 345 * 1.21 ** charge, 0.18, 0.12, 'triangle')
    this.lastCharge = charge
    if (now > this.steps && Math.hypot(p.vx, p.vy) > 144 && !p.stun && !p.slide) {
      this.steps = now + 0.16
      this.hiss(980, 0.105, 0.082)
      this.tone(135, 62, 0.08, 0.07)
    }
    if (now + 0.05 < this.next) return
    if (now - this.next > 0.25) this.next = now
    const delay = Math.max(0, this.next - now),
      i = this.beat++ % 64
    const venue = g.venue || 0
    const urgent = (g.remaining < 15 || g.extra) && !g.practice
    this.next += [0.1132, 0.121, 0.1056][venue] * (urgent ? 0.917 : 1)
    if (i % 16 === 0) this.hiss(680, 2.41, 0.086, delay, 0.25)
    if (!this.prefs.music) return
    // Syncopated 16-step ostinato over four chords, with a plucked lead.
    const base = [
      [146.83, 116.54, 174.61, 130.81],
      [130.81, 164.81, 110, 98],
      [123.47, 98, 146.83, 110]
    ][venue][i >> 4]
    if (venue === 1 && i % 4 === 2) {
      const f = base * [3, 4, 5, 6][(i >> 2) % 4]
      this.tone(f * 1.03, f, 0.44, 0.094, 'sine', delay)
      this.tone(f * 2.01, f * 2, 0.19, 0.04, 'triangle', delay)
    }
    if (venue === 2 && i % 2 === 1) {
      const f = base * [2, 3, 4, 5, 6, 4, 3, 4][(i >> 1) % 8]
      this.tone(f * 1.01, f, 0.18, 0.056, 'triangle', delay)
      if (i % 16 === 15) this.hiss(670, 0.42, 0.079, delay, 0.15, true)
    }
    if (urgent) {
      if (i % 4 === 2) this.tone(96, 39, 0.18, 0.19, 'sine', delay)
      if (i % 8 === 7 || i % 16 > 12) this.hiss(2550, 0.126, 0.09, delay)
    }
    if ([0, 3, 6, 8, 11, 14].includes(i % 16)) {
      const f = base * (i % 8 === 6 ? 1 : 0.5)
      this.tone(f, f, 0.33, 0.185, 'triangle', delay)
      this.tone(f * 2, f * 2, 0.16, 0.025, 'square', delay)
    }
    if (i % 4 === 0) this.tone(120, 37, 0.21, 0.245, 'sine', delay)
    if (i % 8 === 4) this.hiss(1980, 0.212, 0.145, delay)
    if (i % 2 === 0) this.hiss(9100, 0.077, 0.062, delay)
    const melody = [
      4, 0, 6, 5.333, 0, 4, 0, 3, 4, 3, 2, 0, 0, 3, 4, 0, 6, 4, 0, 3, 0, 4, 0, 5, 6, 0, 8, 6, 5, 0,
      4, 0
    ]
    if (i % 2 === 0 && melody[i / 2]) {
      const f = base * melody[i / 2] * [1, 1.5, 1][venue]
      this.tone(f * 1.012, f, 0.29, 0.06, 'triangle', delay)
      this.tone(f * 2, f * 2, 0.11, 0.016, 'sine', delay)
    }
  }
}
