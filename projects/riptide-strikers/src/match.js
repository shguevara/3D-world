import {
  HALF,
  SIDE,
  MATCH,
  STEP,
  TYPES,
  CAST,
  clamp,
  dist,
  len,
  unit,
  toward,
  random,
  cap
} from './roster.js'
import { ball, moveBall, possess, shoot, passBall } from './ball.js'
import { tideAt, updateSea, water, carve, extend, catchWake } from './tide.js'
import { markTeams, decide, passChoice } from './ai.js'

export const neutral = Object.freeze({ x: 0, y: 0 })
const pair = () => [0, 0]
function createPlayer(id, start) {
  const team = id >> 2,
    role = id % 4,
    dir = team ? -1 : 1
  const [x, y] = [team === start ? [-33, 0] : [-319, 47], [-240, -227], [-369, 191], [-610, 0]][
    role
  ]
  return {
    id,
    team,
    dir,
    role,
    type: TYPES[role],
    name: CAST[team][role],
    keeper: role === 3,
    x: x * dir,
    y: y * dir,
    vx: 0,
    vy: 0,
    fx: dir,
    fy: 0,
    face: dir,
    stride: 0,
    stun: 0,
    kick: 0,
    cool: 0,
    charge: 0,
    hold: 0,
    slide: 0,
    wind: 0,
    buffer: 0,
    wake: null,
    plan: null,
    dive: 0,
    diveY: 0,
    tx: 0,
    ty: 0,
    sx: 0,
    sy: 0,
    volleyCool: 0,
    aim: 0
  }
}
function endSlide(p) {
  if (p.wake) p.wake.drawing = false
  p.slide = 0
}
export class Match {
  constructor(seed = Date.now(), venue = 0, cup = false) {
    this.venue = venue
    this.cup = cup
    this.bankAim = false
    this.rand = random(seed)
    this.firstWave = this.rand() < 0.5 ? 1 : -1
    this.score = pair()
    this.reads = [null, null]
    this.time = 0
    this.remaining = MATCH
    this.extra = false
    this.tide = tideAt(0, this.firstWave)
    this.stats = {
      shots: pair(),
      rides: pair(),
      goals: Array(8).fill(0),
      skills: Array(8).fill(0),
      saves: pair(),
      tackles: pair(),
      passes: pair(),
      volleys: pair(),
      oneTwos: pair(),
      finishes: pair(),
      banks: 0,
      bankShots: pair(),
      rails: 0,
      flights: 0
    }
    this.events = []
    this.eventId = 0
    this.wid = 0
    this.dt = STEP
    this.lastGoal = null
    this.kickoff(0)
  }
  emit(name, at, props = {}) {
    this.eventId++
    this.events.push({ name, x: at.x, y: at.y, z: at.z || 0, ...props })
    if (this.events.length > 256) this.events.splice(0, 128)
  }
  kickoff(team) {
    this.players = Array.from({ length: 8 }, (_, i) => createPlayer(i, team))
    if (this.lastGoal) {
      const bias = this.lastGoal.lane
      for (const p of this.players) {
        if (p.team !== team && p.role === 0) p.y = 92 * bias + (this.rand() - 0.5) * 86
        if (!p.keeper && p.role > 0) p.x += this.rand() * 95 - 47.5
      }
    }
    // Each visiting captain leads their own round from center.
    if (team && this.venue) {
      const a = this.players[4],
        b = this.players[4 + this.venue]
      ;[a.x, a.y, b.x, b.y] = [b.x, b.y, a.x, a.y]
    }
    this.bankAim = false
    this.player = this.players[0]
    this.passTarget = null
    this.aim = 0
    this.ball = ball()
    this.wakes = []
    this.phase = 'ready'
    this.wait = 1.3
    this.serving = team
    possess(this, this.players[team ? 4 + this.venue : 0])
    this.emit('whistle', this.ball)
  }
  select(q) {
    if (this.player === q) return
    this.player.buffer = 0
    this.player = q
    q.wind = 0
    this.emit('select', q)
  }
  change() {
    let best = Infinity,
      target
    for (const p of this.players.slice(0, 3))
      if (p !== this.player) {
        const cost = dist(p, this.ball) + p.stun * 160
        if (cost < best) {
          target = p
          best = cost
        }
      }
    this.select(target)
  }
  result() {
    this.phase = 'result'
    this.emit('end', this.ball)
  }
  goal(team) {
    this.score[team]++
    const b = this.ball
    this.phase = 'goal'
    this.wait = 2.32
    this.lastGoal = {
      crossing: { x: (team ? -1 : 1) * HALF, y: b.y, z: b.z },
      team,
      id: b.last?.id,
      kind: b.kind,
      perfect: b.perfect,
      own: b.last?.team !== team,
      lane: Math.sign(b.y)
    }
    const scorer = this.lastGoal.id
    const goals = this.lastGoal.own ? 0 : ++this.stats.goals[scorer]
    const margin = this.score[team] - this.score[1 - team]
    this.lastGoal.call = this.extra
      ? 'GOLDEN GOAL'
      : goals === 3
        ? 'HAT TRICK'
        : !margin
          ? 'EQUALIZER'
          : this.score[0] + this.score[1] === 1
            ? 'FIRST GOAL'
            : margin === 1
              ? this.remaining < 10
                ? 'LATE LEAD'
                : 'TAKES THE LEAD'
              : margin < 0
                ? 'FIGHTING BACK'
                : 'EXTENDS THE LEAD'
    // After a repeat, protect that post next time this scorer winds up.
    // Keepers see the previous goals and the runner, never the aim input.
    const lane = Math.abs(b.y) > 34 ? Math.sign(b.y) : 0
    const last = this.reads[1 - team]
    const same = last && last.lane === lane && last.id === b.last?.id
    this.reads[1 - team] =
      this.lastGoal.own || !lane ? null : { id: b.last.id, lane, count: same ? last.count + 1 : 1 }
    b.x = (team ? -1 : 1) * (HALF + 32)
    b.z = 16
    this.emit('goal', b, { team })
  }
  hit(p, x, y, power, stun) {
    endSlide(p)
    if (this.ball.owner === p) this.ball.owner = null
    p.charge = p.wind = p.buffer = p.dive = p.hold = 0
    p.plan = null
    p.stun = stun / Math.sqrt(p.type.mass)
    p.vx = (x * power) / p.type.mass
    p.vy = (y * power) / p.type.mass
    this.emit('impact', p)
  }
  startSlide(p, input) {
    const [x, y] = len(input.x, input.y) > 0.16 ? unit(input.x, input.y) : [p.fx, p.fy]
    p.sx = x
    p.sy = y
    p.wind = p.charge = p.buffer = 0
    p.plan = null
    p.cool = p.type.cool
    p.slide = 0.39
    p.wake = carve(p, ++this.wid)
    this.wakes.push(p.wake)
    if (this.ball.owner === p) catchWake(this, p.wake, 8)
    this.emit('slide', p, { team: p.team })
  }
  move(p, i, dt) {
    const b = this.ball
    for (const k of ['cool', 'dive', 'kick', 'buffer', 'volleyCool']) p[k] = cap(p[k], dt)
    const wet = water(this.tide, p.x)
    if (p.stun) {
      p.stun = cap(p.stun, dt)
      p.vx *= 1 - dt * (5 - wet * 2)
      p.vy *= 1 - dt * (5 - wet * 2)
    } else {
      if (i.slide && !p.cool && !p.keeper) this.startSlide(p, i)
      if (p.slide) {
        if (i.release && b.ride?.w === p.wake && !b.ride.finish) {
          const timed = p.slide <= 0.17
          b.ride.finish = { aim: i.aim ?? i.y, timed }
          this.emit('prime', p, { team: p.team, timed })
        }
        let angle = Math.atan2(p.sy, p.sx)
        if (len(i.x, i.y) > 0.2) {
          const diff = Math.atan2(i.y, i.x) - angle
          const maxTurn = dt * (p.role === 1 ? 4.6 : 3.6)
          angle += clamp(Math.atan2(Math.sin(diff), Math.cos(diff)), -maxTurn, maxTurn)
        }
        p.fx = p.sx = Math.cos(angle)
        p.fy = p.sy = Math.sin(angle)
        const v = 393 + p.slide * 1010 + wet * 110
        p.vx = p.sx * v
        p.vy = p.sy * v
      } else {
        if (b.owner === p) {
          p.hold += dt
          if (i.pass) passBall(this, p, i)
          else if (!p.keeper) {
            if (i.shoot) p.charge = Math.min(1.2, p.charge + dt)
            if (i.release || p.buffer > 0 || p.charge >= 1.2)
              shoot(this, p, i.aim ?? i.y, null, !!i.lob && !this.practice)
            else if (!i.shoot) p.charge = 0
          }
        } else if (i.release && !p.volleyCool) {
          p.buffer = 0.2
          p.volleyCool = 0.62
          p.aim = i.aim ?? i.y
        }
        const mag = len(i.x, i.y)
        const [x, y] = mag > 0.04 ? unit(i.x, i.y) : [0, 0]
        if (mag > 0.1 && !p.keeper && !p.kick) {
          p.fx = x
          p.fy = y
        }
        const scale = (b.owner === p ? (p.charge ? 0.58 : 0.91) : 1) * (p.dive ? 1.42 : 1)
        const speed = p.type.speed * scale * Math.min(1, mag)
        const accel = p.type.accel * dt * (1 - wet * 0.69) * (mag < 0.08 ? 1.45 : 1)
        p.vx = toward(p.vx, x * speed + wet * this.tide.dir * 244, accel)
        p.vy = toward(p.vy, y * speed, accel)
      }
      if (Math.abs(p.fx) > 0.22) p.face = Math.sign(p.fx)
      if (p.charge || p.keeper) p.face = p.dir
    }
    p.stride += dt * len(p.vx, p.vy) * (p.role === 2 ? 0.046 : 0.053)
    p.x += p.vx * dt
    p.y += p.vy * dt
    this.bound(p)
    if (p.slide) {
      extend(p.wake, p)
      p.slide = cap(p.slide, dt)
      if (!p.slide) endSlide(p)
    }
  }
  bound(p) {
    p.x = clamp(p.x, -HALF + 12, HALF - 12)
    p.y = clamp(p.y, -SIDE + 9, SIDE - 9)
    if (p.keeper) {
      p.x = clamp(p.x * p.dir, -HALF + 12, -HALF + 123) * p.dir
      p.y = clamp(p.y, -157, 157)
    }
  }
  bump(a, b) {
    const gap = dist(a, b),
      min = 20 * (a.type.scale + b.type.scale)
    if (gap > min + (a.slide || b.slide ? 11 : 0) || a.stun || b.stun) return
    const [nx, ny] = unit(b.x - a.x, b.y - a.y)
    if (a.team !== b.team && (a.slide || b.slide)) {
      if (a.slide && b.slide) {
        // Simultaneous tackles send both runners tumbling, leaving both wakes.
        this.hit(a, -nx, -ny, 533, 0.46)
        this.hit(b, nx, ny, 533, 0.46)
        this.emit('clash', a)
        return
      }
      const p = a.slide ? a : b,
        q = p === a ? b : a
      if (q.keeper && this.ball.owner === q) return
      const steal = this.ball.owner === q
      if (steal) {
        this.stats.tackles[p.team]++
        catchWake(this, p.wake, Math.max(0, p.wake.length - 38))
      }
      this.hit(q, p.sx, p.sy, 432 * p.type.mass, 0.54)
      if (steal) this.emit('steal', p, { team: p.team })
      return
    }
    const amount = (min - gap) * 0.55
    a.x -= (nx * amount) / a.type.mass
    a.y -= (ny * amount) / a.type.mass
    b.x += (nx * amount) / b.type.mass
    b.y += (ny * amount) / b.type.mass
    if (a.team === b.team) return
    const p = this.ball.owner === a ? a : this.ball.owner === b ? b : null
    const q = p === b ? a : b
    if (p && !p.keeper && p.hold > 0.43 && (q.keeper || dist(this.ball, q) < 37)) {
      const [dx, dy] = unit(p.x - q.x, p.y - q.y)
      this.hit(p, dx, dy, 488 * q.type.mass, 0.38)
      this.stats.tackles[q.team]++
      possess(this, q)
      this.emit('steal', q, { team: q.team })
    }
  }
  step(input = neutral, dt = STEP) {
    this.dt = dt
    if (this.phase === 'result') return
    if (this.phase === 'goal') {
      this.wait -= dt
      if ((input.skip || input.pass) && this.wait < 2.03) this.wait = 0
      if (this.wait <= 0) {
        if (this.extra || (!this.remaining && this.score[0] !== this.score[1])) this.result()
        else {
          this.kickoff(1 - this.lastGoal.team)
          if (!this.remaining) {
            this.extra = true
            this.emit('extra', this.ball)
          }
        }
      }
      return
    }
    if (this.phase === 'ready') {
      this.wait -= dt
      if (
        this.wait > 0 &&
        !(input.x || input.y || input.pass || input.shoot || input.slide || input.release)
      )
        return
      this.phase = 'play'
      this.emit('start', this.ball)
    }
    this.time += dt
    this.remaining = cap(this.remaining, dt)
    updateSea(this, dt)
    const b = this.ball
    if (input.pass && b.owner !== this.player) {
      if (b.target === this.player && b.last?.team === 0 && !b.last.keeper) {
        b.returnTo = b.last
        this.emit('call', b.last)
      } else this.change()
    }
    if (b.returnTo && (!b.target || input.release || input.slide)) b.returnTo = null
    markTeams(this)
    const controlled = this.player
    for (const p of this.players) {
      const cmd = p === controlled ? input : p.stun ? neutral : decide(this, p)
      this.move(p, cmd, dt)
    }
    for (let i = 0; i < this.players.length; i++) {
      const p = this.players[i]
      for (let j = i + 1; j < this.players.length; j++) this.bump(p, this.players[j])
      this.bound(p)
    }
    moveBall(this, dt)
    this.aim = input.y || 0
    this.bankAim = !!input.lob && b.owner === this.player
    this.passTarget =
      b.owner === this.player && !this.player.charge
        ? passChoice(this, this.player, input.x, input.y)
        : null
    if (!this.remaining && this.phase === 'play' && !this.extra) {
      if (this.score[0] === this.score[1]) {
        this.extra = true
        this.emit('extra', this.ball)
      } else this.result()
    }
  }
}
