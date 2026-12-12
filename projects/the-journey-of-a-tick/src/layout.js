import { train } from './movement.js'
// The dial faces +Z. Each entry is a fixed arbor position in scene units.
// Each mesh occupies its own axial plane, including the driven pinion.
export const axes = {
  barrel: [1.015, 0.83],
  centre: [0, 0],
  third: [-0.73, 0.74],
  fourth: [-1.55, 0],
  escape: [-1.32, -1],
  fork: [-0.614, -1],
  balance: [0.5, -1],
  cannon: [0, 0],
  intermediate: [0.53, -0.18],
  hourWheel: [0, 0],
  ratchet: [1.015, 0.83],
  crownWheel: [2.08, 0.34],
}
export const pair = (driver, driven, teeth, leaves, z) => {
  const a = axes[driver],
    b = axes[driven]
  const theta = Math.atan2(b[1] - a[1], b[0] - a[0])
  const module = (2 * Math.hypot(b[0] - a[0], b[1] - a[1])) / (teeth + leaves)
  return {
    driver,
    driven,
    z,
    module,
    wheel: { n: teeth, r: (teeth * module) / 2, phase: theta },
    pinion: { n: leaves, r: (leaves * module) / 2, phase: theta + Math.PI + Math.PI / leaves },
  }
}
export const running = train
  .slice(1)
  .map(([id, , leaves], i) => pair(train[i][0], id, train[i][1], leaves, -0.067 + 0.073 * i))
export const display = [
  pair('cannon', 'intermediate', 12, 36, 0.446),
  pair('intermediate', 'hourWheel', 10, 40, 0.512),
]
export const winding = pair('ratchet', 'crownWheel', 48, 28, 0.21)
// Short relieved teaching teeth leave backlash around the synthetic pitch
// circles. Contacts are schematic. No inference of watch tooth profiles.
export const flank = [
  [-0.5, -0.94],
  [-0.339, -0.94],
  [-0.294, -0.74],
  [-0.162, 0.59],
  [-0.122, 0.72],
  [0.122, 0.72],
  [0.162, 0.59],
  [0.294, -0.74],
  [0.339, -0.94],
]
