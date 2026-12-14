export const HALF = 650,
  SIDE = 380,
  GOAL = 122,
  BAR = 96,
  STEP = 1 / 120,
  MATCH = 90
export const TEAMS = ['Suns', 'Orcas']
export const CAST = [
  ['Kai', 'Mika', 'Bo', 'Pip'],
  ['Rei', 'Aya', 'Duke', 'Fin']
]
export const KITS = [
  { main: '#ff3826', light: '#ff8044', dark: '#ad1130', trim: '#ffdb35', wake: '#ff8e18' },
  { main: '#1653ec', light: '#3b93ff', dark: '#1f2298', trim: '#5bffff', wake: '#2360ff' }
]
export const TYPES = [
  {
    number: 7,
    skill: 'Cyclone',
    color: '#ffb30c',
    speed: 274,
    accel: 1650,
    mass: 1,
    reach: 33,
    scale: 1,
    cool: 1.7
  },
  {
    number: 11,
    skill: 'Skyfall',
    color: '#ff65b1',
    speed: 305,
    accel: 1980,
    mass: 0.84,
    reach: 31,
    scale: 0.94,
    cool: 1.52
  },
  {
    number: 4,
    skill: 'Breaker',
    color: '#b489ff',
    speed: 239,
    accel: 1330,
    mass: 1.39,
    reach: 38,
    scale: 1.12,
    cool: 1.93
  },
  {
    number: 1,
    skill: 'Keeper',
    color: '#ffde29',
    speed: 303,
    accel: 2000,
    mass: 1.2,
    reach: 46,
    scale: 1.03,
    cool: 1
  }
]
export const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x))
export const len = Math.hypot
export const dist = (a, b) => len(a.x - b.x, a.y - b.y)
export function unit(x, y, fallback = 1) {
  const l = len(x, y)
  return l < 0.0001 ? [fallback, 0] : [x / l, y / l]
}
export const toward = (a, b, n) => a + clamp(b - a, -n, n)
export const sweet = (t) => t >= 0.64 && t <= 0.88
export const charged = (t) => t >= 0.5
export const cap = (t, d) => Math.max(0, t - d)
export function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
