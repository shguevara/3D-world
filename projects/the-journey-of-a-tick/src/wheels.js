import { TAU, PI, cos, sin, group, mesh, disc, ring, bead, shape, surface, polish } from './craft.js'
import { axes, flank } from './layout.js'

// Closed corrugated rim, with face, side walls and two polished bevels.
export function rim(g, mat, r, n, inner, d, z, profile = flank) {
  const m = (r * 2) / n,
    b = Math.min(m * 0.112, d * 0.16)
  const section = [
    [inner, 0, d / 2 - b],
    [inner + b, 0, d / 2],
    [r - b, 1, d / 2],
    [r, 1, d / 2 - b],
    [r, 1, b - d / 2],
    [r - b, 1, -d / 2],
    [inner + b, 0, -d / 2],
    [inner, 0, b - d / 2],
    [inner, 0, d / 2 - b],
  ]
  const geo = surface(n * profile.length, section.length - 1, (_, __, i, j) => {
    const [t, h] = profile[i % profile.length],
      a = (TAU * (Math.floor(i / profile.length) + t)) / n
    const [rho, k, v] = section[j],
      radius = rho + k * h * m
    return [radius * cos(a), radius * sin(a), v]
  })
  // Profile runs clockwise in cross-section.
  const index = geo.index.array
  for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]]
  geo.computeVertexNormals()
  return mesh(g, geo, mat, 0, 0, z)
}
export function spokes(g, mat, r, hub, count, d, z, w = 0.044) {
  const s = [
    [hub * 0.76, -w * 1.25],
    [hub + w, -w * 0.71],
    [r * 0.84, -w * 0.55],
    [r, -w * 1.5],
    [r, w * 1.5],
    [r * 0.84, w * 0.55],
    [hub + w, w * 0.71],
    [hub * 0.76, w * 1.25],
  ]
  const arm = shape(g, mat, s, d, z, 0.003)
  for (let i = 1; i < count; i++) g.add(arm.clone().rotateZ((TAU * i) / count))
  disc(g, mat, hub, d + 0.012, 0, 0, z, 0.006, 48)
}
export function wheel(g, m, { r, n, phase }, z, mat = m.gold, solid = false) {
  const part = group(g, 0, 0, z)
  part.rotation.z = phase
  const inner = r * (solid ? 0.51 : 0.83)
  rim(part, mat, r, n, inner, 0.042, 0)
  if (solid) {
    disc(part, mat, inner + 0.001, 0.042, 0, 0, 0, 0.002, 32)
  } else {
    spokes(part, mat, inner + 0.002, Math.max(0.086, r * 0.18), r > 0.7 ? 5 : 6, 0.032, 0, 0.047 * r)
    bead(part, m.bright, inner + 0.005, 0.0048, 0, 0, 0.021)
    bead(part, m.bronze, r * 0.92, 0.003, 0, 0, 0.021)
    ring(part, m.bright, r * 0.232, 0.018, 0.012, 0, 0, 0.022, 0.003, 48)
  }
  return part
}
export function shaft(root, id) {
  return group(root, ...axes[id], 0, id)
}
// Shape the ribbon in place. Its inner endpoint tracks the staff. The
// outer end remains pinned. Flex is an illustration, never a torque law.
export function spring(g, mat, { r, inner, turns, width, height, z, offset = 0 }) {
  const count = turns * 44
  const geo = surface(4, count, () => [0, 0, 0], false)
  const pos = geo.getAttribute('position')
  const obj = mesh(g, geo, mat, 0, 0, z)
  obj.frustumCulled = false
  const cs = new Float32Array(count + 1),
    sn = cs.slice()
  for (let j = 0; j <= count; j++) {
    const a = (TAU * turns * j) / count + offset
    cs[j] = cos(a)
    sn[j] = sin(a)
  }
  let last
  return (twist, tension = 0) => {
    if (last === twist + tension) return
    last = twist + tension
    for (let i = 0; i <= count; i++) {
      const t = i / count,
        a = twist * (1 - t)
      const R = inner + (r - inner) * (t - tension * t * (1 - t))
      const x = cs[i] * cos(a) - sn[i] * sin(a),
        y = cs[i] * sin(a) + sn[i] * cos(a)
      for (let j = 0; j <= 4; j++) {
        const rho = R + ((j < 2 || j === 4 ? -1 : 1) * width) / 2
        pos.setXYZ(i * 5 + j, rho * x, rho * y, ((j === 1 || j === 2 ? 1 : -1) * height) / 2)
      }
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
  }
}
