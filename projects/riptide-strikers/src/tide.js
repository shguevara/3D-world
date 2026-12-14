import { HALF, SIDE, clamp, dist, len, unit } from './roster.js'

// A wake is an ordered polyline in world space. Its newest point follows a
// sliding boot. The exit tangent, including modest aim assist, is shared by
// the preview, ball and AI. A wake can be consumed only once.
export function extend(w, p) {
  const a = w.pts.at(-1)
  const [nx, ny] = unit(p.sx, p.sy)
  const q = {
    x: clamp(p.x + nx * 34, -HALF + 2, HALF - 2),
    y: clamp(p.y + ny * 34, -SIDE + 2, SIDE - 2)
  }
  const step = dist(a, q)
  if (step > 2) {
    w.length += step
    w.pts.push({ ...q, s: w.length })
  }
  w.end = w.pts.at(-1)
  const target = Math.sign(nx) * HALF
  const offset = Math.atan2(clamp(-w.end.y, -250, 250), Math.max(1, Math.abs(target - w.end.x)))
  let angle = Math.atan2(ny, Math.abs(nx))
  if (Math.abs(angle - offset) < 0.46) angle += (offset - angle) * 0.64
  w.dx = Math.sign(nx) * Math.cos(angle)
  w.dy = Math.sin(angle)
}
export function carve(p, id) {
  const origin = { x: p.x - p.sx * 18, y: p.y - p.sy * 18, s: 0 }
  const w = {
    id,
    owner: p.id,
    team: p.team,
    pts: [origin],
    length: 0,
    life: 4.4,
    hot: 0,
    drawing: true,
    used: false
  }
  extend(w, p)
  return w
}
export function closest(w, x, y) {
  // The samples are at most ~7 units apart on the steady part of a slide.
  let d = Infinity,
    s = 0
  for (let i = 1; i < w.pts.length; i++) {
    const a = w.pts[i - 1],
      b = w.pts[i],
      dx = b.x - a.x,
      dy = b.y - a.y
    const f = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy), 0, 1)
    const d2 = (x - a.x - f * dx) ** 2 + (y - a.y - f * dy) ** 2
    if (d2 < d) {
      d = d2
      s = a.s + (b.s - a.s) * f
    }
  }
  return { d: Math.sqrt(d), s }
}
export function catchWake(g, w, s) {
  const b = g.ball
  const previous = b.ride?.w
  if (previous) previous.life = 0.24
  b.chain = previous ? b.chain + 1 : 1
  w.used = true
  // Slow for a beat so that a just-started slide can finish the stroke.
  b.ride = { w, s, entry: s, delay: previous ? 0 : 0.05 }
  b.z = 4
  b.vz = 0
  b.spin = 0
  b.dive = null
  b.owner = null
  b.target = null
  b.returnTo = null
  b.punch = 0
  b.perfect = false
  b.vx = b.vy = 0
  b.last = g.players[w.owner]
  b.kind = 'wake'
  g.stats.rides[w.team]++
  g.emit('ride', b, { team: w.team, chain: b.chain })
}
export function surf(g, dt) {
  const b = g.ball,
    r = b.ride,
    w = r.w
  r.delay -= dt
  if (r.delay < 0) r.s = Math.min(w.length, r.s + dt * (w.drawing ? 640 : 1370))
  let i = 1
  while (i < w.pts.length - 1 && w.pts[i].s < r.s) i++
  const a = w.pts[i - 1],
    q = w.pts[i]
  const f = clamp((r.s - a.s) / (q.s - a.s), 0, 1)
  b.x = a.x + (q.x - a.x) * f
  b.y = a.y + (q.y - a.y) * f
  b.z = 6 + Math.sin(f * Math.PI) * 2
  b.angle += dt * 19 * w.dx
  // A second line crossing the run can steal it. Each line burns out after
  // one ride, and we require travel before a junction can transfer again.
  if (r.s - r.entry >= 42) {
    for (let i = g.wakes.length - 1; i >= 0; i--) {
      const next = g.wakes[i]
      if (next.used || next.life <= 0) continue
      const q = closest(next, b.x, b.y)
      if (q.d < 17) {
        catchWake(g, next, q.s)
        return
      }
    }
  }
  if (r.s < w.length || w.drawing) return
  const hot = w.hot > 0
  const speed = (hot ? 1430 : 1050) + Math.min(320, (b.chain - 1) * 160)
  b.ride = null
  w.life = 0.28
  // A queued finish belongs to the actual slider. A relay or a collision
  // breaks that link, preserving the defender's chance to disrupt the shot.
  if (r.finish && !b.last.stun && b.last.wake === w) {
    return { ...r.finish, p: b.last, x: b.x, y: b.y, hot, speed }
  }
  b.vx = w.dx * speed
  b.vy = w.dy * speed
  b.vz = hot ? 238 : 115
  b.lock = 0.13
  b.lifetime = 0.96
  b.punch = hot ? 1 : 0
  b.perfect = hot
  g.emit(hot ? 'superwake' : 'launch', b, { team: w.team, chain: b.chain })
}

export function tideAt(t, first = 1) {
  const cycle = 12,
    n = Math.floor(t / cycle),
    phase = t % cycle
  const dir = (n % 2 ? -1 : 1) * first
  const x = ((phase - 8) * 425 - 850) * dir
  return { x, dir, warning: phase > 5.5 && phase < 8, active: phase >= 8, wait: 8 - phase }
}
export function updateSea(g, dt) {
  const old = g.tide
  const t = (g.tide = tideAt(g.time, g.firstWave))
  if (!old.warning && t.warning) g.emit('horn', { x: -t.dir * HALF, y: 0 })
  if (!old.active && t.active) g.emit('swell', { x: 0, y: 0 })
  g.wakes = g.wakes.filter((w) => w.life > 0 || w === g.ball.ride?.w)
  for (const w of g.wakes) {
    if (!w.drawing) w.life -= dt
    w.hot = Math.max(0, w.hot - dt)
    if (t.active && w.pts.some((a) => Math.abs(t.x - a.x) < 62)) w.hot = 2.2
  }
}
export const water = (t, x) => (t.active ? clamp(1 - Math.abs(t.x - x) / 105, 0, 1) : 0)
