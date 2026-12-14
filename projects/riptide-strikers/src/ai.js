import { HALF, SIDE, clamp, dist, len, unit } from './roster.js'
import { gateExit, gates } from './venues.js'
import { water } from './tide.js'

function seek(p, x, y) {
  const [dx, dy] = unit(x - p.x, y - p.y, 0)
  const k = clamp(len(x - p.x, y - p.y) / 45, 0, 1)
  return { x: dx * k, y: dy * k }
}
export function intercept(g, p) {
  const b = g.ball
  if (b.lift) {
    const out = gateExit(b.lift.side)
    return { x: out.x + out.dx * 32, y: out.y + out.dy * 32 }
  }
  if (b.ride) {
    const { end, dx, dy } = b.ride.w
    return { x: end.x + dx * 95, y: end.y + dy * 95 }
  }
  const tau = clamp(dist(p, b) / 780, 0.045, 0.36)
  const vx = b.owner ? b.owner.vx * 0.85 : b.vx
  const vy = b.owner ? b.owner.vy * 0.85 : b.vy
  const surge = water(g.tide, b.x) * g.tide.dir
  return {
    x: clamp(b.x + (vx + surge * 150) * tau, -HALF + 8, HALF - 8),
    y: clamp(b.y + vy * tau, -SIDE + 8, SIDE - 8)
  }
}

export function passChoice(g, p, x, y) {
  const [dx, dy] = unit(x, y, p.dir)
  const ai = p !== g.player
  let best = -Infinity,
    q
  for (const a of g.players) {
    if (a.benched || a === p || a.team !== p.team || a.keeper) continue
    const [tx, ty] = unit(a.x - p.x, a.y - p.y)
    let score = dx * tx + dy * ty - dist(a, p) * 0.00035 - (a.stun + a.slide) * 2
    if (ai) {
      const room = Math.min(...g.players.filter((r) => r.team !== p.team).map((r) => dist(a, r)))
      score += Math.min(220, room) / 245 + ((a.x - p.x) * p.dir) / 520
    }
    if (score > best) {
      q = a
      best = score
    }
  }
  return q
}

export function markTeams(g) {
  // Pick a primary challenger once per side. The others screen passing lanes.
  g.chasers = [null, null]
  for (let team = 0; team < 2; team++) {
    let best = Infinity
    for (const p of g.players) {
      if (p.team !== team || p.keeper) continue
      const cost = dist(p, intercept(g, p)) / p.type.speed + p.stun + (p === g.player ? 0.18 : 0)
      if (cost < best) {
        best = cost
        g.chasers[team] = p
      }
    }
  }
}
function goalkeep(g, p) {
  const b = g.ball,
    d = p.dir,
    goal = -HALF * d,
    coming = b.vx * d < 0
  p.guard = 0
  if (b.owner === p) return { x: d, y: 0, pass: p.hold > 0.49, lob: true }
  const danger = coming && Math.abs(b.x - goal) < 239
  const predict = danger ? clamp(Math.abs((goal - b.x) / b.vx), 0, 0.052) : 0
  let y = clamp(b.y * (danger ? 0.46 : 0.43) + b.vy * predict, -100, 100)
  // Read a bank only after it turns. A late ricochet or a moving keeper
  // can still beat this forecast, especially at the near post.
  if (
    coming &&
    ['Bank shot', 'Fire bank', 'Skyway'].includes(b.kind) &&
    !b.lift &&
    Math.abs(goal - b.x) < 313 &&
    b.vy * b.y < 0
  ) {
    const t = clamp((goal - b.x) / b.vx - 0.032, 0, 0.42)
    y = clamp(b.y + b.vy * t, -105, 105)
  }
  const read = g.reads[p.team]
  if (
    read?.count >= 2 &&
    (b.owner?.charge > 0.25 || (!b.owner && coming && b.kind)) &&
    b.last?.id === read.id &&
    !b.lift &&
    !b.ride
  ) {
    p.guard = read.lane
    y = read.lane * 99
    // A shot passing the center of this half with opposite lateral
    // velocity is already bending away. Break the commitment and chase.
    if (!b.owner && Math.abs(b.x - goal) < 243 && b.vy * read.lane < -75) y = b.y * 0.62
  }
  const advance = b.owner && b.owner.team !== p.team && Math.abs(b.x - goal) < 187
  const target = goal + d * (advance ? 80 : 29)
  if (p.dive > 0) return { x: 0, y: p.diveY }
  if (danger && !p.cool && Math.abs(b.x - p.x) < Math.abs(b.vx) * 0.096 && Math.abs(y - p.y) > 24) {
    p.dive = 0.22
    p.diveY = Math.sign(y - p.y)
    p.cool = 0.72
    p.vy = p.diveY * 409
    g.emit('dive', p)
  }
  return seek(p, target, y)
}

function attack(g, p) {
  const d = p.dir,
    b = g.ball
  const left = HALF - d * p.x
  const rivals = g.players.filter((a) => a.team !== p.team && !a.stun)
  let near = Infinity,
    def
  for (const a of rivals)
    if (dist(p, a) < near) {
      def = a
      near = dist(p, a)
    }
  const pass = passChoice(g, p, d, 0)
  const progress = (pass.x - p.x) * d
  if (!p.plan) {
    const keep = g.players[3 + 4 * (1 - p.team)]
    const side = Math.abs(keep.y) > 16 ? -Math.sign(keep.y) : g.rand() > 0.5 ? 1 : -1
    p.plan = {
      side,
      drift: g.rand() > 0.5 ? 1 : -1,
      range: 438 + g.rand() * 321,
      power: g.rand() > 0.28 ? 0.51 + g.rand() * 0.26 : 0.14,
      combo: g.rand(),
      wait: 0.29 + g.rand() * 0.34
    }
  }
  const plan = p.plan
  // The pier favors bank shots. At night look for the home vortex
  // from the defensive half, unless a defender guards the other end.
  if (g.venue && !plan.route && !p.charge) {
    const gate = gates[p.team],
      exit = gates[1 - p.team]
    if (
      g.venue === 1 &&
      left > 300 &&
      left < 940 &&
      plan.combo < (p.role === 1 ? 0.38 : 0.17) &&
      p.hold > 0.08
    )
      plan.route = 'bank'
    if (
      g.venue === 2 &&
      p.x * d < 15 &&
      dist(p, gate) < 435 &&
      rivals.every((q) => dist(q, exit) > 95) &&
      plan.combo < (p.role === 2 ? 0.48 : 0.22) &&
      p.hold > 0.08
    )
      plan.route = 'gate'
  }
  if (plan.route) {
    const fire = p.charge >= (near < 102 || plan.route === 'gate' ? 0.12 : 0.49)
    return {
      x: 0,
      y: 0,
      aim: plan.route === 'gate' ? 0 : def && def.y > p.y ? -1 : 1,
      shoot: !fire,
      release: fire,
      lob: true
    }
  }
  const room = def ? Math.sign(p.y - def.y) || plan.drift : plan.drift
  // Carve down an open lane under pressure; the forward tangent is assisted.
  if (!p.charge && p.hold > 0.28 && p.cool <= 0 && left > 240 && near < 142 && plan.combo < 0.27) {
    return { x: d, y: clamp(-p.y / left, -0.6, 0.6), slide: true }
  }
  if (
    !p.charge &&
    p.hold > plan.wait * 0.8 &&
    progress > 52 &&
    (near < 130 || plan.combo > 0.71) &&
    left > 260
  ) {
    return { x: d, y: 0, pass: true, lob: near < 106 || plan.combo > 0.87 }
  }
  if (p.charge || (p.hold > 0.1 && left < plan.range && Math.abs(p.y) < 245)) {
    const h =
      near < 63 && p.charge < 0.23 && plan.combo < 0.34 ? Math.min(plan.power, 0.14) : plan.power
    return {
      x: d * 0.6,
      y: plan.side * 0.43,
      aim: plan.side,
      shoot: p.charge < h,
      release: p.charge >= h
    }
  }
  const stream = water(g.tide, p.x)
  return seek(
    p,
    d * (HALF - 74),
    clamp(p.y * 0.18 + plan.drift * 54 + room * Math.max(0, 173 - near) - stream * 30, -230, 230)
  )
}

export function decide(g, p) {
  if (p.keeper) return goalkeep(g, p)
  const b = g.ball,
    d = p.dir
  if (b.owner === p) return attack(g, p)
  if (p.slide > 0) {
    const outlet = b.ride?.w
    const canFinish =
      outlet === p.wake && p.slide < 0.14 && p.x * d > 225 && p.sx * d > 0.1 && !b.ride.finish
    return {
      x: p.sx,
      y: p.sy,
      release: canFinish,
      aim: Math.sign(-g.players[p.team ? 3 : 7].y) || 1
    }
  }
  if (b.target && b.returnTo === p) {
    const flank = Math.sign(p.y - b.target.y) || 1
    return seek(p, d * (HALF - 95), clamp(p.y + flank * 78, -310, 310))
  }
  if (b.target === p && !b.ride) return seek(p, b.x + b.vx * 0.08, b.y + b.vy * 0.08)
  if (b.owner?.team === p.team || b.target?.team === p.team) {
    // Stagger the overlap run and the reset pass.
    const anchor = p.role === 2
    const wing = p.role === 1 ? -1 : 1
    const x = clamp(b.x * d + (anchor ? -215 : 238), anchor ? -410 : -160, anchor ? 185 : 526)
    const y = wing * (158 + Math.sin(g.time * 2 + p.id) * 39) + b.y * 0.21
    return seek(p, x * d, y)
  }
  const point = intercept(g, p)
  if (g.chasers[p.team] === p || (dist(p, b) < 131 && !b.owner)) {
    if (b.lift) {
      const command = seek(p, point.x, point.y)
      if (dist(p, point) < 72 && b.lift.time > 0.6 && !p.cool)
        return { x: d, y: -point.y / 630, slide: true }
      return command
    }
    const danger = b.owner && !b.owner.keeper
    const ai = seek(p, point.x, point.y)
    if (danger) {
      ai.x *= 0.86
      ai.y *= 0.86
    }
    if (
      !p.volleyCool &&
      !p.wind &&
      !b.owner &&
      !b.ride &&
      b.vx * d < -410 &&
      dist(p, b) < 147 &&
      dist(p, b) > 65 &&
      dist(p, point) < 80 &&
      g.rand() < g.dt * 1.65
    ) {
      return { ...ai, release: true, aim: p.y > 0 ? -1 : 1 }
    }
    if (p.wind > 0) {
      ai.x = p.tx
      ai.y = p.ty
      if (p.wind <= g.dt) {
        ai.slide = true
        p.wind = 0
      } else {
        p.wind -= g.dt
        ai.x *= 0.15
        ai.y *= 0.15
      }
    } else if (
      !p.cool &&
      b.z < 39 &&
      dist(p, b) < (danger ? 133 : 92) &&
      (danger || b.vx * d < -236) &&
      g.rand() < g.dt * 2.6
    ) {
      // Lock direction during the visible anticipation. A sidestep beats it.
      ;[p.tx, p.ty] = unit(point.x - p.x, point.y - p.y, d)
      p.wind = 0.24
      g.emit('tell', p)
    }
    return ai
  }
  p.wind = 0
  const side = p.role === 1 ? -1 : p.role === 2 ? 1 : b.y > 0 ? -1 : 1
  const bx = point.x * d
  const lane = clamp(point.y * 0.53 + side * 115, -258, 258)
  return seek(p, d * clamp(bx * 0.72 - (p.role === 2 ? 281 : 173), -540, 265), lane)
}
