import { HALF, SIDE, GOAL, BAR, clamp, len, dist, unit, sweet, charged, cap } from './roster.js'
import { catchWake, closest, surf, water } from './tide.js'
import { fireBank, bankBoost, tryGate, flyGate, RESTITUTION } from './venues.js'
import { passChoice } from './ai.js'

export function ball() {
  return {
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    spin: 0,
    angle: 0,
    owner: null,
    last: null,
    target: null,
    ride: null,
    lift: null,
    railLock: 0,
    gateLock: 0,
    chain: 0,
    lock: 0,
    kind: '',
    dive: null,
    lifetime: 0,
    punch: 0,
    perfect: false
  }
}
function ordinary(b) {
  b.dive = null
  b.returnTo = null
  b.kind = ''
  b.spin = b.punch = b.lifetime = b.chain = 0
  b.perfect = false
}
function release(b, p) {
  b.owner = null
  b.last = p
  b.target = null
  b.lock = 0.18
  ordinary(b)
  p.kick = 0.24
  p.charge = p.hold = p.buffer = 0
  p.plan = null
  p.wind = 0
}
export function dribble(g, p) {
  const b = g.ball
  b.x = clamp(p.x + p.fx * 33, -HALF + 2, HALF - 2)
  b.y = clamp(p.y + p.fy * 32, -SIDE + 2, SIDE - 2)
  b.z = Math.abs(Math.sin(p.stride)) * 3
  b.vx = p.vx
  b.vy = p.vy
}
export function possess(g, p) {
  const b = g.ball
  ordinary(b)
  b.owner = p
  b.last = p
  b.ride = b.target = null
  b.vz = 0
  b.lock = 0
  p.hold = 0
  p.plan = null
  p.wind = 0
  if (!p.team && !p.keeper) g.select(p)
  if (p.keeper) {
    p.fx = p.dir
    p.fy = 0
  }
  dribble(g, p)
  g.emit(p.keeper ? 'save' : 'touch', p)
}
export function shotLane(p, vertical = 0) {
  const y = clamp(vertical, -1, 1)
  return clamp(y * 101 + (Math.abs(y) < 0.2 ? -p.y * 0.27 : 0), -103, 103)
}
export function shoot(g, p, vertical = 0, outlet = null, bank = false) {
  const b = g.ball,
    d = p.dir,
    t = p.charge
  const special = charged(t),
    perfect = sweet(t)
  const role = p.role
  const y = clamp(vertical, -1, 1)
  // End point assistance keeps the keyboard usable with only three aim lanes.
  const target = shotLane(p, y)
  p.fx = d
  p.fy = 0
  release(b, p)
  if (bank) return fireBank(g, p, vertical, t, perfect)
  b.x = outlet?.x ?? clamp(p.x + d * 33, -HALF + 2, HALF - 2)
  b.y = outlet?.y ?? p.y
  b.z = 6
  const run = Math.max(0, p.vx * d) * 0.35
  const base =
    (special ? [998, 879, 1105][role] : 683 + Math.min(0.48, t) * 326) + run + (perfect ? 156 : 0)
  const speed = outlet ? Math.max(base, outlet.speed) : base
  const [nx, ny] = unit(HALF * d - b.x, target - b.y, d)
  const flight = Math.max(0.14, dist(b, { x: d * HALF, y: target }) / speed)
  b.vx = nx * speed
  b.vy = ny * speed
  b.vz = clamp(flight * 390, 110, 217)
  b.lifetime = 1.38
  b.perfect = perfect
  b.kind = special ? p.type.skill : 'shot'
  if (special) {
    g.stats.skills[p.id]++
    if (role === 0) {
      const side = Math.sign(y) || Math.sign(p.y) || -1
      b.spin = -side * clamp(1.78 / flight, 1.42, 4.6) * speed
      b.vy -= b.spin * flight * 0.5
      b.vz = 139
    } else if (role === 1) {
      b.dive = { time: 0, duration: Math.max(0.22, flight * 0.81), peak: perfect ? 166 : 139 }
      b.vz = 0
    } else {
      b.punch = perfect ? 2 : 1
      b.vz = 34
    }
  }
  if (outlet?.hot) b.punch = Math.max(1, b.punch)
  g.stats.shots[p.team]++
  g.emit(b.kind, b, { team: p.team, id: p.id, perfect, dx: nx, dy: ny })
}

export function passBall(g, p, input, back = null) {
  const b = g.ball,
    q = back || passChoice(g, p, input.x, input.y)
  const lob = input.lob
  const speed = lob ? 650 : back ? 996 : 820
  const travel = dist(p, q) / speed
  const lead = Math.min(0.23, travel * 0.46)
  const [dx, dy] = unit(q.x + q.vx * lead - p.x, q.y + q.vy * lead - p.y, p.dir)
  release(b, p)
  p.fx = dx
  p.fy = dy
  b.target = q
  b.x = clamp(p.x + dx * 32, -HALF + 3, HALF - 3)
  b.y = clamp(p.y + dy * 32, -SIDE + 3, SIDE - 3)
  b.vx = dx * speed
  b.vy = dy * speed
  b.vz = lob ? clamp(travel * 505, 240, 550) : 49
  b.z = lob ? 25 : 2
  b.kind = lob ? 'lob' : 'pass'
  b.lifetime = Math.max(0.54, travel * 1.38)
  if (!p.team) g.select(q)
  g.stats.passes[p.team]++
  if (back) {
    g.stats.oneTwos[p.team]++
    g.emit('oneTwo', p, { team: p.team })
  }
  g.emit(b.kind, b)
}
function impacts(g, dt) {
  const b = g.ball
  if (b.dive) {
    const a = b.dive
    a.time += dt
    const t = clamp(a.time / a.duration, 0, 1)
    b.z = 6 + 4 * a.peak * t * (1 - t)
    if (t >= 1) {
      b.dive = null
      b.vz = 178
      g.emit('crash', b, { team: b.last.team })
      for (const p of g.players)
        if (!p.keeper && dist(b, p) < (b.perfect ? 112 : 88)) {
          const [dx, dy] = unit(p.x - b.x, p.y - b.y)
          g.hit(p, dx, dy, 321, 0.37)
        }
    }
  } else {
    b.vz -= 1010 * dt
    b.z += b.vz * dt
    if (b.z <= 0) {
      if (b.vz < -119) g.emit('bounce', b)
      b.z = 0
      b.vz = b.vz < -96 ? -b.vz * 0.53 : 0
    }
  }
  if (Math.abs(b.y) > SIDE) {
    b.y = Math.sign(b.y) * (2 * SIDE - Math.abs(b.y))
    b.vy *= -RESTITUTION
    b.spin *= -0.4
    b.target = null
    g.stats.banks++
    if (!bankBoost(g, b)) g.emit('bank', b)
  }
  if (Math.abs(b.x) >= HALF) {
    if (Math.abs(b.y) < GOAL && b.z < BAR) {
      g.goal(b.x > 0 ? 0 : 1)
      return
    }
    b.x = Math.sign(b.x) * (2 * HALF - Math.abs(b.x))
    b.vx *= -0.76
    if (Math.abs(b.y) < GOAL + 14) {
      b.vz = -165
      g.emit('post', b)
    } else g.emit('bank', b)
    ordinary(b)
    b.target = null
    g.stats.banks++
  }
}
function contest(g) {
  const b = g.ball,
    speed = len(b.vx, b.vy)
  for (const p of g.players) {
    if (p.benched || p.stun || (b.last === p && b.lock > 0)) continue
    const r =
      p.type.reach + (p.keeper ? (p.dive ? 5 : 0) - (b.perfect ? 9 : 3) : 0) + (p.slide ? 8 : 0)
    if (Math.abs(b.x - p.x) > r || dist(b, p) > r) continue
    if (!p.keeper && p.buffer && !p.slide && b.z < 77 && speed > 225) {
      const z = b.z
      // Steal momentum from a fast incoming ball. A dead ball still needs
      // an ordinary windup. This is subject to the same timing for both teams.
      p.charge = speed > 730 ? 0.56 : 0.32
      if (!p.team) g.select(p)
      shoot(g, p, p.aim)
      if (!b.dive) {
        b.z = Math.max(7, z)
        b.vz = Math.max(35, b.vz - z * 1.5)
      }
      g.stats.volleys[p.team]++
      g.emit('volley', b, { team: p.team })
      return
    }
    if (b.z > (p.keeper ? (p.dive ? 94 : 72) : p.slide ? 25 : 44)) continue
    if (p.slide && !p.wake.used && b.z < 24) {
      catchWake(g, p.wake, closest(p.wake, b.x, b.y).s)
      return
    }
    // The intended receiver cushions a pass even at full pace.
    if (speed < 495 || p === b.target || (p.keeper && speed < (p.dive ? 1050 : 811))) {
      if (p.keeper) g.stats.saves[p.team]++
      const back = p === b.target && b.returnTo
      possess(g, p)
      if (back && !back.stun && !p.slide) passBall(g, p, { lob: false }, back)
      return
    }
    const [nx, ny] = unit(b.vx, b.vy)
    if (b.punch && !p.keeper) {
      g.hit(p, nx, ny, 673, 0.72)
      b.punch--
      b.vx *= 0.89
      b.vy *= 0.89
      g.emit('smash', b)
      continue
    }
    if (p.keeper) {
      g.stats.saves[p.team]++
      g.emit('parry', b, { team: p.team })
      p.stun = 0.31
      p.vx = -p.dir * 145
      b.vx = p.dir * clamp(speed * 0.54, 320, 706)
      b.vy = Math.sign(b.y - p.y || 1) * 382
    } else {
      const [rx, ry] = unit(b.x - p.x, b.y - p.y)
      const along = Math.min(0, rx * b.vx + ry * b.vy)
      b.vx = (b.vx - 2 * along * rx) * 0.58
      b.vy = (b.vy - 2 * along * ry) * 0.58
      g.hit(p, nx, ny, speed * 0.43, 0.31)
      g.emit('block', b)
    }
    b.last = p
    b.target = null
    b.lock = 0.14
    b.vz = 222
    ordinary(b)
    return
  }
}

// During a pass, follow a running receiver by at most three radians/second.
// A bank, interception, wake, or running past the ball ends the assist.
function leadReceiver(b, dt) {
  const p = b.target
  if (!p) return
  const dx = p.x - b.x,
    dy = p.y - b.y
  if (dx * b.vx + dy * b.vy <= 0) {
    b.target = null
    return
  }
  const speed = len(b.vx, b.vy),
    lead = clamp(len(dx, dy) / speed, 0, 0.29)
  const angle = Math.atan2(b.vy, b.vx)
  const diff = Math.atan2(dy + p.vy * lead, dx + p.vx * lead) - angle
  const next = angle + clamp(Math.atan2(Math.sin(diff), Math.cos(diff)), -3 * dt, 3 * dt)
  b.vx = speed * Math.cos(next)
  b.vy = speed * Math.sin(next)
}
export function moveBall(g, dt) {
  const b = g.ball
  b.lock = cap(b.lock, dt)
  b.railLock = cap(b.railLock, dt)
  b.gateLock = cap(b.gateLock, dt)
  if (b.lift) {
    if (!flyGate(g, b, dt)) resolveGround(g, b)
    return
  }
  if (b.ride) {
    const strike = surf(g, dt)
    if (strike) {
      const { p, aim, timed } = strike
      p.charge = timed ? 0.56 : 0.32
      shoot(g, p, aim, strike)
      g.stats.finishes[p.team]++
      g.emit('finish', b, { team: p.team, id: p.id, timed })
    }
    return
  }
  b.angle += dt * (b.vx + 0.3 * b.vy) * 0.061
  if (b.owner) {
    dribble(g, b.owner)
    const p = b.owner
    if (!p.keeper && Math.abs(b.y) < GOAL && (p.x + p.fx * 33) * p.dir > HALF) g.goal(p.team)
    return
  }
  b.lifetime = cap(b.lifetime, dt)
  if (!b.lifetime) {
    ordinary(b)
    b.target = null
  }
  leadReceiver(b, dt)
  const drag = Math.exp(
    -dt * (b.z > 4 ? 0.061 : b.kind === 'pass' ? 0.27 : b.lifetime ? 0.24 : 1.17)
  )
  const strength = water(g.tide, b.x)
  if (strength && b.z < 51) {
    b.vx += strength * g.tide.dir * 1210 * dt
    b.vy *= 1 - dt * strength * 0.48
  }
  b.vx *= drag
  b.vy = (b.vy + b.spin * dt) * drag
  b.x += b.vx * dt
  b.y += b.vy * dt
  impacts(g, dt)
  if (g.phase !== 'play') return
  resolveGround(g, b)
}
function resolveGround(g, b) {
  if (b.z < 24) {
    for (let j = g.wakes.length - 1; j >= 0; j--) {
      const w = g.wakes[j]
      if (w.used || w.life <= 0) continue
      const q = closest(w, b.x, b.y)
      if (q.d < (w.hot ? 38 : 26)) {
        catchWake(g, w, q.s)
        return
      }
    }
  }
  if (!tryGate(g, b)) contest(g)
}
