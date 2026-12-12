// All time boundaries are integral microseconds. Tick zero precedes the
// displayed baseline by one banking interval. Positive angles face clockwise.
export const FULL = 52 * 18000
export const START = 10 * 3600 + 8 * 60
export const PHASE = ['Unlock', 'Impulse', 'Drop', 'Opposite lock', 'Free swing']
export const BOUNDS = [0, 8000, 24000, 30000, 36000, 200000]
const [, UNLOCK, IMPULSE, COMMIT, BANK, PERIOD] = BOUNDS
const count = (tick) => Math.floor((tick - COMMIT) / PERIOD)
const side = (cycle) => (cycle % 2 ? 'Entry' : 'Exit')

export const train = [
  // id, wheel, pinion, average period label
  ['barrel', 80, 0, '8 h'],
  ['centre', 80, 10, '1 h'],
  ['third', 75, 10, '450 s'],
  ['fourth', 80, 10, '60 s'],
  ['escape', 15, 8, '6 s'],
]
export function angles(q) {
  const a = { barrel: -q / 400 }
  train.slice(1).forEach(([id, , pinion], i) => {
    const [driver, teeth] = train[i]
    a[id] = (-a[driver] * teeth) / pinion
  })
  a.cannon = a.centre
  a.intermediate = (-a.cannon * 12) / 36
  a.hourWheel = (-a.intermediate * 10) / 40
  a.hour = 304 + a.hourWheel
  a.minute = 48 + a.cannon
  a.seconds = a.fourth
  return a
}
export function clock(seconds) {
  const t = Math.floor(seconds)
  return [Math.floor(t / 3600) % 12 || 12, Math.floor(t / 60) % 60, t % 60]
    .map((v) => String(v).padStart(2, '0'))
    .join(':')
}
export class Movement {
  constructor() {
    this.reset()
  }
  reset() {
    this.tick = BANK
    this.remainder = 0
    this.reserve = FULL / 2
    this.crown = 0
    this.status = 'running'
    this.mode = 'playing'
    this.speed = 1
    this.pendingPreset = false
  }
  get safe() {
    return this.tick % PERIOD >= BANK
  }
  get stopped() {
    return ['stopped', 'depleted'].includes(this.status)
  }
  get canWind() {
    return (
      this.reserve < FULL &&
      (this.mode !== 'inspection' || this.safe) &&
      (this.reserve > 0 || this.stopped) &&
      !this.pendingPreset
    )
  }
  snapshot() {
    const cycle = Math.floor(this.tick / PERIOD)
    const part = this.tick % PERIOD
    const phase = BOUNDS.findIndex((b) => b > part) - 1
    const progress = (part - BOUNDS[phase]) / (BOUNDS[phase + 1] - BOUNDS[phase])
    const fraction = [0, 0.8 * progress, 0.8 + 0.2 * progress, 1, 1][phase]
    const q = cycle - 1 + fraction
    const n = count(this.tick)
    const u = part / PERIOD
    const dir = cycle % 2 ? 1 : -1
    const balance = dir * Math.sin(Math.PI * (u - 0.08))
    const fork =
      dir *
      [-1 + progress * 0.29, -0.71 + progress * 1.42, 0.71 + progress * 0.18, 0.89 + progress * 0.11, 1][
        phase
      ]
    const active = side(n + 1)
    return Object.freeze({
      t: (this.tick - BANK) / 1e6,
      speed: this.speed,
      mode: this.mode,
      status: this.status,
      canWind: this.canWind,
      stopped: this.stopped,
      safe: this.safe,
      pendingPreset: this.pendingPreset,
      crown: this.crown,
      reserve: this.reserve,
      cycle,
      u,
      phase,
      progress,
      q,
      n,
      active,
      next: side(n + 2),
      releasing: side(cycle),
      locked: phase !== 1 && phase !== 2,
      balancePhase: ((cycle % 2) + u) * 0.5,
      balance,
      fork,
      initial: START,
      indicated: START + q / 5,
      a: Object.freeze(angles(q)),
    })
  }
  wind() {
    if (!this.canWind) return false
    const delta = Math.min(FULL / 10, FULL - this.reserve)
    this.crown += (delta / (FULL / 10)) * 120
    this.reserve += delta
    if (this.status === 'depleted') this.status = 'stopped'
    return true
  }
  nearEmpty() {
    if (this.status === 'depleted') return
    if (this.safe) this.reserve = 5
    else this.pendingPreset = true
  }
  hold() {
    if (!this.stopped) this.status = this.safe ? 'stopped' : 'pending'
  }
  restart() {
    if (this.reserve && this.stopped) this.status = 'running'
  }
  setSpeed(speed) {
    if ([0.1, 0.25, 1].includes(speed)) this.speed = speed
  }
  pause() {
    this.mode = 'paused'
  }
  play() {
    if (!this.stopped) this.mode = 'playing'
  }
  update(wallSeconds) {
    if (this.stopped || this.mode !== 'playing' || !(wallSeconds > 0)) return
    const exact = wallSeconds * this.speed * 1e6 + this.remainder
    const delta = Math.round(exact)
    this.remainder = exact - delta
    this.advance(this.tick + delta)
  }
  step() {
    if (this.stopped) return
    this.mode = 'inspection'
    this.remainder = 0
    const part = this.tick % PERIOD
    this.advance(this.tick - part + BOUNDS.find((b) => b > part))
  }
  // Count the commits in (tick, target] in one batch. Split at every
  // intervention or terminal bank so an overshooting frame cannot skip it.
  advance(target) {
    while (this.tick < target && !this.stopped) {
      const bank = this.tick - (this.tick % PERIOD) + BANK
      const terminal = (count(this.tick) + this.reserve) * PERIOD + BANK
      const limit = this.status === 'pending' || this.pendingPreset ? bank : Infinity
      const end = Math.min(target, terminal, limit)
      this.reserve -= count(end) - count(this.tick)
      this.tick = end
      if (end === limit && this.pendingPreset) {
        this.reserve = 5
        this.pendingPreset = false
      }
      if (!this.reserve && end === terminal) this.status = 'depleted'
      else if (end === limit && this.status === 'pending') this.status = 'stopped'
      if (this.stopped) this.remainder = 0
    }
  }
}
