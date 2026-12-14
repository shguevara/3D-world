// Shared field rules. A reflected aim is solved against the real wall
// restitution, so the preview remains correct for either attacking side.
import { HALF, SIDE, clamp, len, unit } from './roster.js'

export const venues = [
  {
    name: 'Breakwater',
    hour: 'Noon',
    captain: 4,
    subtitle: 'Rei  /  Quick passes',
    tip: 'Slide with the ball, then release K in gold. A surge makes your wake even faster.',
    pitch: ['#038f93', '#16bc9f', '#07a899', '#008f91']
  },
  {
    name: 'Sunset Pier',
    hour: 'Dusk',
    captain: 5,
    subtitle: 'Aya  /  Bank shots',
    tip: 'Hold Shift and release K to bank a shot. Aim up or down to pick a rail. Orange rails add power.',
    pitch: ['#543e95', '#24779b', '#198dae', '#274083']
  },
  {
    name: 'Neon Bay',
    hour: 'Midnight',
    captain: 6,
    subtitle: 'Duke  /  Skyways',
    tip: 'Release K with Shift and no direction to feed the left vortex. Defend the right one to prevent a counter.',
    pitch: ['#112764', '#064e89', '#03618c', '#142a65']
  }
]
export const gates = [
  { x: -208, y: 179 },
  { x: 208, y: -179 }
]
export const GATE_RADIUS = 62,
  FLIGHT = 0.72,
  RAIL = 514,
  RESTITUTION = 0.82
export function bankLine(p, aim, venue) {
  const x = clamp(p.x + p.dir * 33, -HALF + 2, HALF - 2),
    y = p.y
  if (venue === 2 && Math.abs(aim) < 0.22) {
    const gate = gates[p.team]
    return { x, y, wall: gate.y, hit: gate.x, gate: true }
  }
  const d = Math.abs(aim) > 0.2 ? Math.sign(aim) : y > 0 ? 1 : -1
  const wall = d * SIDE,
    toWall = SIDE - y * d,
    target = -101 * d
  const hit = x + ((p.dir * HALF - x) * toWall) / (toWall + (SIDE + 101) / RESTITUTION)
  return { x, y, wall, hit, target, gate: false }
}
export function fireBank(g, p, aim, t, perfect) {
  const b = g.ball,
    path = bankLine(p, aim, g.venue)
  const [dx, dy] = unit(path.hit - path.x, path.wall - path.y, p.dir)
  const speed = 1040 + Math.min(t, 0.83) * 332 + (perfect ? 180 : 0)
  Object.assign(b, {
    x: path.x,
    y: path.y,
    z: 4,
    vx: speed * dx,
    vy: speed * dy,
    vz: 68,
    kind: path.gate ? 'Sky pass' : 'Bank shot',
    lifetime: 2.4,
    perfect
  })
  g.stats.shots[p.team]++
  g.stats.bankShots[p.team]++
  g.emit('bankShot', b, { id: p.id, team: p.team, perfect, gate: path.gate })
}
export function bankBoost(g, b) {
  if (g.venue !== 1 || Math.abs(b.x) > RAIL || b.z > 42 || b.railLock > 0) return false
  const speed = len(b.vx, b.vy)
  if (speed < 180) return false
  const k = clamp(speed * 1.27, 1230, 1800) / speed
  b.vx *= k
  b.vy *= k
  b.spin *= k
  b.vz = 148
  b.dive = b.returnTo = null
  b.z = 7
  b.lifetime = 1.45
  b.kind = 'Fire bank'
  b.punch = Math.max(1, b.punch)
  b.railLock = 0.52
  g.stats.rails++
  g.emit('fireBank', b, { team: b.last?.team, id: b.last?.id })
  return true
}
export function tryGate(g, b) {
  if (g.venue !== 2 || b.gateLock > 0 || b.z >= 24 || len(b.vx, b.vy) < 130) return false
  const side = b.x > 0 ? 1 : 0
  const a = gates[side],
    target = gates[1 - side]
  if (len(a.x - b.x, a.y - b.y) > GATE_RADIUS) return false
  // A continuous arc makes the landing point contestable. The wake check
  // precedes this capture and runs again on the very tick of touchdown.
  b.lift = { side, x: b.x, y: b.y, z: b.z, time: 0, hot: false }
  b.target = b.returnTo = b.dive = null
  b.chain = b.spin = b.vz = b.punch = 0
  b.perfect = false
  b.kind = 'Skyway'
  b.vx = (target.x - b.x) / FLIGHT
  b.vy = (target.y - b.y) / FLIGHT
  g.stats.flights++
  g.emit('lift', b, { side })
  return true
}
export function gateExit(side) {
  const to = gates[1 - side]
  const d = side ? -1 : 1
  const [dx, dy] = unit(d * HALF - to.x, -Math.sign(to.y) * 96 - to.y)
  return { ...to, dx, dy }
}
export function flyGate(g, b, dt) {
  const lift = b.lift
  const exit = gateExit(lift.side)
  const s = clamp((lift.time += dt) / FLIGHT, 0, 1)
  b.x = lift.x + (exit.x - lift.x) * s
  b.y = lift.y + (exit.y - lift.y) * s
  b.z = lift.z * (1 - s) + s * 7 + 4 * 173 * s * (1 - s)
  b.angle += dt * b.vx * 0.064
  if (!lift.hot && g.tide.active && Math.abs(g.tide.x - b.x) < 65) {
    lift.hot = true
    g.emit('electric', b)
  }
  if (s < 1) return true
  const v = lift.hot ? 1540 : 1140
  b.vx = v * exit.dx
  b.vy = v * exit.dy
  b.vz = 99
  b.punch = Number(lift.hot)
  b.perfect = lift.hot
  b.lift = null
  b.lifetime = 1
  b.gateLock = 0.7
  g.emit('landing', b, { perfect: b.perfect })
  return false
}
