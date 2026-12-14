import { KITS, TYPES, clamp, len, charged, sweet } from './roster.js'
import { shotLane } from './ball.js'
import {
  ink,
  white,
  yellow,
  aqua,
  proj,
  poly,
  line,
  oval,
  box,
  ramp,
  text,
  spark,
  tau,
  path,
  sx,
  sy
} from './draw.js'

function chevron(c, x, y, dx, dy, col, k = 1) {
  c.save()
  c.translate(x, y)
  c.rotate(Math.atan2(dy * 0.74, dx))
  c.scale(k, k)
  poly(c, col, -11, -10, -3, -10, 7, 0, -3, 10, -11, 10, -1, 0)
  c.restore()
}
export function swell(c, tide, t) {
  if (!tide.active) return
  const d = tide.dir
  const v = tide.x
  c.save()
  const x0 = sx(v, -380),
    x1 = sx(v, 380)
  const clip = [...proj(-657, -393), ...proj(657, -393), ...proj(657, 393), ...proj(-657, 393)]
  path(c, clip, true)
  c.clip()
  const band = ramp(
    c,
    sx(v - d * 110, 0),
    0,
    sx(v + d * 110, 0),
    0,
    '#0074ba00',
    '#007df08a',
    '#0097efc9',
    '#5df7ff88',
    '#ffffff00'
  )
  poly(c, band, x0 - d * 160, 200, x0 + d * 160, 200, x1 + d * 160, 795, x1 - d * 160, 795)
  const ridge = []
  for (let j = 0; j <= 60; j++) {
    const y = -405 + j * 13.5,
      x = sx(v, y) + Math.sin(j * 0.67 + t * 6) * 12
    const size = 8 + 6 * Math.sin(t * 4 + j)
    oval(c, '#b7fdffaa', x + 29 * d, sy(y), size + 4, 6)
    oval(c, white, x + Math.cos(j * 13.67 + t * 3) * 31, sy(y) - (j % 9), size * 0.55, 2.8)
    if (j % 6 === 0) chevron(c, x - d * 26, sy(y), d, 0, '#d5ffffce', 1.45)
    ridge.push(x + 23 * d, sy(y))
  }
  line(c, '#dfffff', 5, ...ridge)
  c.restore()
}
export function wakes(c, g, t) {
  c.save()
  c.lineJoin = 'round'
  c.lineCap = 'round'
  for (const w of g.wakes) {
    const active = g.ball.ride?.w === w
    if (w.length < 2) continue
    const pts = w.pts,
      a = []
    for (const q of pts) a.push(...proj(q.x, q.y))
    const col = w.hot ? '#ffbc00' : KITS[w.team].wake
    c.globalAlpha = clamp(w.life * 2, 0, 1) * (w.used && !active ? 0.5 : 1)
    line(c, '#03639963', w.hot ? 54 : 43, ...a)
    line(c, '#bfffffc9', w.hot ? 45 : 33, ...a)
    line(c, col, w.hot ? 38 : 26, ...a)
    line(c, active ? '#fff' : '#002d7359', w.hot ? 25 : 17, ...a)
    let next = (t * 76) % 47
    for (let i = 1; i < pts.length; i++) {
      const q = pts[i]
      if (q.s > next) {
        const [x, y] = proj(q.x, q.y)
        const prev = pts[i - 1]
        chevron(c, x, y, q.x - prev.x, q.y - prev.y, white, 0.82)
        next += 47
      }
      if (i % 4 === 0) {
        const [x, y] = proj(q.x, q.y)
        oval(c, '#fff9', x + Math.sin(i + t) * 24, y + Math.cos(i + t) * 18, 5, 2)
      }
    }
    if (active && g.ball.ride.finish) {
      const center = w.end,
        aim = g.ball.ride.finish.aim
      chevron(
        c,
        ...proj(center.x, center.y),
        650 * g.ball.last.dir - center.x,
        shotLane(g.ball.last, aim) - center.y,
        yellow,
        1.6
      )
    } else if (!w.used || active) {
      const [x, y] = proj(w.end.x + w.dx * 23, w.end.y + w.dy * 23)
      chevron(c, x, y, w.dx, w.dy, ink, 1.75)
      chevron(c, x, y, w.dx, w.dy, w.hot ? yellow : white, 1.23)
    }
  }
  c.restore()
}
export function aimMarkers(c, g, pad, t) {
  if (g.phase === 'goal') return
  const b = g.ball,
    p = g.player
  if (g.practice && g.lesson === 2 && !g.feedback && b.x > p.x && b.vx <= 0) {
    const [x, y] = proj(p.x, p.y)
    const near = b.x - p.x < 214
    c.beginPath()
    c.ellipse(x, y, 214, 135, 0, -0.71, 0.71)
    c.strokeStyle = near ? yellow : '#beffff'
    c.lineWidth = 7
    c.stroke()
    text(
      c,
      near ? 'NOW!' : 'VOLLEY ZONE',
      x + 143,
      y - 110,
      27,
      near ? yellow : white,
      'center',
      -0.1,
      5
    )
  }
  const back = b.target === p && b.last?.team === 0 && !b.last.keeper
  const receiver = back ? b.last : g.passTarget
  if (receiver && len(receiver.x - p.x, receiver.y - p.y) > 78) {
    const [x, y] = proj(receiver.x, receiver.y)
    const call = b.returnTo === receiver
    const col = call ? yellow : aqua
    c.save()
    c.setLineDash([16, 9])
    c.lineDashOffset = -t * 38
    c.beginPath()
    c.ellipse(x, y, 35, 15, 0, 0, tau)
    c.strokeStyle = ink
    c.lineWidth = 5
    c.stroke()
    c.strokeStyle = col
    c.lineWidth = 3
    c.stroke()
    c.restore()
    const label = call ? '1–2' : pad ? 'A' : 'J'
    box(c, ink, x - 15, y + 10, 30, 25, 3)
    text(c, label, x, y + 22, 20, col)
  }
  const ownSlide = b.ride && b.ride.w === p.wake
  if (ownSlide && p.slide) {
    const [x, y] = proj(p.x, p.y)
    const timing = p.slide <= 0.17
    const armed = b.ride.finish
    const col = armed ? (armed.timed ? yellow : white) : timing ? yellow : aqua
    const label = armed
      ? armed.timed
        ? p.type.skill.toUpperCase()
        : 'LOCKED'
      : (pad ? 'X' : 'K') + '  FINISH'
    const h = y + 33
    box(c, ink, x - 56, h - 15, 112, 36, 4)
    text(c, label, x, h, 22, col)
    box(c, '#768bac', x - 51, h + 13, 100, 5)
    box(c, yellow, x + 5, h + 13, 44, 5)
    box(c, white, x - 51 + 100 * (1 - p.slide / 0.39), h + 10, 4, 10)
  }
  if ((p.charge && b.owner === p && !g.bankAim) || (ownSlide && b.ride.finish)) {
    const [x, y] = proj(650, shotLane(p, b.ride?.finish?.aim ?? g.aim), 28)
    const col = sweet(p.charge) || b.ride?.finish?.timed ? yellow : white
    const r = 17 + Math.sin(t * 9) * 2
    for (const [color, width] of [
      [ink, 7],
      [col, 4]
    ]) {
      c.strokeStyle = color
      c.lineWidth = width
      c.beginPath()
      c.arc(x, y, r, 0, tau)
      c.stroke()
      for (const d of [-1, 1]) {
        line(c, color, width, x + r * d * 0.7, y, x + r * d * 1.4, y)
        line(c, color, width, x, y + r * d * 0.7, x, y + r * d * 1.4)
      }
    }
  }
}
export function windups(c, g, t) {
  for (const p of g.players) {
    if (p.buffer) {
      const [x, y] = proj(p.x, p.y)
      c.beginPath()
      c.ellipse(x, y - 6, 41, 19, 0, 0, (tau * p.buffer) / 0.2)
      c.strokeStyle = yellow
      c.lineWidth = 5
      c.stroke()
      spark(c, x + p.dir * 31, y - 17, 11)
    }
    if (!p.charge && !p.wind) continue
    const [x, y] = proj(p.x, p.y)
    if (p.wind) {
      line(c, '#f96125bb', 8, x, y, ...proj(p.x + p.tx * 85, p.y + p.ty * 85))
      continue
    }
    const k = clamp(p.charge * 1.7, 0, 1)
    const col = charged(p.charge) ? p.type.color : '#a6f9ff'
    const r = 76 * k
    const grad = c.createRadialGradient(x, y - 30, 5, x, y - 30, Math.max(5.1, r))
    grad.addColorStop(0, col)
    grad.addColorStop(1, col + '00')
    oval(c, grad, x, y - 30, r)
    for (let i = 0; i < 9; i++) {
      const a = t * 7 + (i * tau) / 9,
        dist = (37 + 16 * Math.sin(i * 36 + t * 7)) * k
      const u = x + Math.cos(a) * dist,
        v = y - 21 + Math.sin(a) * dist
      line(c, col, 3, u, v, x + (u - x) * 1.27, y - 21 + (v - y + 21) * 1.28)
      spark(c, u, v, 4 * k)
    }
  }
}

const power = ['Cyclone', 'Breaker', 'Skyfall']
const burst = [
  'launch',
  'superwake',
  'bankShot',
  'fireBank',
  'lift',
  'landing',
  'electric',
  'crash',
  'impact',
  'clash',
  'smash',
  'parry',
  'post',
  'shot',
  'block',
  ...power
]
export class Effects {
  constructor() {
    this.parts = []
    this.rings = []
    this.trail = []
    this.shake = 0
    this.caption = null
    this.flash = 0
  }
  spawn(x, y, color, v, life, size, shape = 'drop', bias = 0) {
    const theta = Math.random() * tau
    this.parts.push({
      x,
      y,
      color,
      vx: Math.cos(theta) * v + bias,
      vy: Math.sin(theta) * v - 0.8 * v,
      life,
      max: life,
      size,
      shape,
      theta
    })
    if (this.parts.length > 215) this.parts.shift()
  }
  event(e, still) {
    const [x, y] = proj(e.x, e.y, e.z)
    const skill = power.includes(e.name)
    const wave = e.name === 'launch' || e.name === 'superwake'
    const big = e.name === 'goal'
    const col = skill
      ? TYPES[e.id % 4].color
      : e.perfect || e.name === 'superwake'
        ? yellow
        : e.team != null
          ? KITS[e.team].wake
          : aqua
    if (big || e.name === 'whistle') this.trail = []
    if (burst.includes(e.name) || big) {
      const force = big ? 3 : skill || wave || e.name === 'crash' ? 2 : 1
      this.shake = still ? 0 : Math.max(this.shake, force * 3)
      this.rings.push({ x, y, col, life: 0.33, force })
      if (force > 1) this.flash = still ? 0 : force * 0.05
      for (let i = 0; i < force * (still ? 3 : 13); i++) {
        this.spawn(
          x,
          y,
          i % 2 ? white : col,
          Math.random() * 245 * force,
          0.21 + Math.random() * 0.37,
          4 + Math.random() * 7,
          i % 3 ? 'ray' : 'star'
        )
      }
      if (big)
        for (let i = 0; i < (still ? 24 : 136); i++) {
          this.spawn(
            Math.random() * 1600,
            Math.random() * 645 - 132,
            [yellow, aqua, '#ff472d', white][i % 4],
            Math.random() * 119,
            1.85,
            6 + Math.random() * 5,
            'paper'
          )
        }
    }
    if (skill || wave || e.name === 'extra') {
      this.caption = {
        label:
          e.name === 'extra'
            ? 'GOLDEN GOAL'
            : wave
              ? e.chain > 1
                ? 'WAKE RELAY ×' + e.chain
                : e.name === 'superwake'
                  ? 'TIDAL BLAST'
                  : 'WAKE RIDE'
              : (e.perfect ? 'PERFECT  ' : '') + e.name.toUpperCase() + '!',
        team: e.team,
        id: e.id,
        col,
        life: 0.84
      }
    }
    if (['bankShot', 'fireBank', 'lift', 'landing', 'electric'].includes(e.name)) {
      const label = {
        bankShot: e.gate ? 'SKY PASS' : e.perfect ? 'PERFECT BANK' : 'BANK SHOT',
        fireBank: 'FIRE BANK!',
        lift: 'SKYWAY!',
        landing: e.perfect ? 'THUNDER STRIKE!' : 'SKYWAY EXIT',
        electric: 'STORM CHARGE!'
      }[e.name]
      this.caption = {
        label,
        id: e.id,
        team: e.team,
        col: e.name === 'fireBank' ? '#ffae33' : e.perfect ? yellow : aqua,
        life: 0.69
      }
      if (e.name === 'fireBank' || e.name === 'landing') this.trail = []
    }
    if (e.name === 'oneTwo' || e.name === 'finish') {
      const combo = e.name === 'oneTwo'
      this.caption = {
        label: combo
          ? 'ONE–TWO!'
          : e.timed
            ? 'WAKE ' + TYPES[e.id % 4].skill.toUpperCase() + '!'
            : 'WAKE FINISH!',
        team: e.team,
        id: e.id,
        col: combo ? aqua : yellow,
        life: 0.75
      }
    }
  }
  step(g, dt, still) {
    this.shake = Math.max(0, this.shake - 36 * dt)
    this.flash = Math.max(0, this.flash - 1.7 * dt)
    if (this.caption) this.caption.life -= dt
    for (const r of this.rings) r.life -= dt
    this.rings = this.rings.filter((p) => p.life > 0)
    const b = g.ball,
      fast = len(b.vx, b.vy) > 380 || b.ride
    const col =
      b.kind === 'Skyway'
        ? b.perfect || b.lift?.hot
          ? yellow
          : '#59fff9'
        : b.kind === 'Fire bank'
          ? '#ff800d'
          : b.kind === 'Bank shot'
            ? '#ffef70'
            : b.kind === 'wake'
              ? b.perfect
                ? yellow
                : '#2efaff'
              : power.includes(b.kind)
                ? b.last.type.color
                : '#efffff'
    this.trail = this.trail.filter((p) => (p.life -= dt) > 0)
    if (fast && !b.owner && g.phase === 'play') {
      const [x, y] = proj(b.x, b.y, b.z * 0.84 + 13)
      const life = still ? 0.075 : b.kind === 'Cyclone' ? 0.37 : 0.19
      this.trail.push({ x, y, life, max: life, col, kind: still ? '' : b.kind })
      if (this.trail.length > 31) this.trail.shift()
      if (!still && b.kind && Math.random() < 0.65) this.spawn(x, y, col, 87, 0.19, 6, 'star')
    }
    for (const p of g.players) {
      const moving = len(p.vx, p.vy) > 90
      if (g.phase !== 'play' || !moving || still) continue
      if (p.slide > 0 || Math.random() < dt * 11) {
        const [x, y] = proj(p.x, p.y)
        this.spawn(x, y, '#f4fffd', p.slide ? 142 : 52, 0.28, p.slide ? 9 : 4, 'drop', -p.vx * 0.25)
      }
    }
    this.parts = this.parts.filter((p) => (p.life -= dt) > 0)
    for (const p of this.parts) {
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.vy += (p.shape === 'paper' ? 665 : 819) * dt
    }
  }
  drawTrail(c) {
    c.save()
    c.lineCap = 'round'
    for (let i = 1; i < this.trail.length; i++) {
      const a = this.trail[i - 1],
        b = this.trail[i]
      const spacing = len(b.x - a.x, b.y - a.y)
      if (spacing > 126 || spacing < 0.01) continue
      const k = a.life / a.max
      c.globalAlpha = k * 0.87
      const strong = power.includes(b.kind) || ['wake', 'Fire bank', 'Skyway'].includes(b.kind)
      const width = strong ? 49 : 26
      if (strong) {
        const nx = (a.y - b.y) / spacing,
          ny = (b.x - a.x) / spacing
        c.globalAlpha = 0.28 * k
        line(c, a.col, 78 * k, a.x, a.y, b.x, b.y)
        c.globalAlpha = 0.94 * k
        const radius = b.kind === 'Breaker' ? 31 : 25
        const offset = radius * Math.cos(k * 16) * (1 - k * 0.47)
        line(
          c,
          white,
          5 * k,
          a.x + nx * offset,
          a.y + ny * offset,
          b.x + nx * offset,
          b.y + ny * offset
        )
        if (i % 3 === 1)
          spark(c, b.x - nx * 24, b.y - ny * 24, k * 8, b.kind === 'Cyclone' ? yellow : white)
      }
      line(c, a.col, width * k, a.x, a.y, b.x, b.y)
      line(c, white, width * 0.38 * k, a.x, a.y, b.x, b.y)
    }
    const a = this.trail.at(-1),
      b = this.trail.at(-2)
    if (a && b && a.life > 0.75 * a.max && power.includes(a.kind)) {
      c.translate(a.x, a.y)
      c.rotate(Math.atan2(a.y - b.y, a.x - b.x))
      c.globalAlpha = 0.96
      if (a.kind === 'Cyclone') {
        for (let i = 1; i <= 3; i++) {
          c.beginPath()
          c.ellipse(-32 * i, 0, 9, 39 - i * 3, 0.19, i * 0.3, 5.4 + i * 0.21)
          c.strokeStyle = i === 2 ? yellow : white
          c.lineWidth = 4
          c.stroke()
        }
      } else if (a.kind === 'Breaker') {
        for (const d of [-1, 1]) {
          poly(c, a.col, 13, 0, -61, 51 * d, -42, 24 * d, -124, 40 * d, -61, 6 * d)
          line(c, white, 3, 9, 0, -49, 40 * d, -30, 17 * d, -107, 33 * d)
        }
      } else {
        spark(c, 0, 0, 37, a.col)
        for (let j = -1; j <= 1; j += 2)
          poly(c, white, -6, j * 12, -67, j * 36, -31, j * 13, -153, j * 18)
      }
    }
    c.restore()
  }
  draw(c) {
    c.save()
    for (const p of this.rings) {
      const k = p.life / 0.33
      c.globalAlpha = k
      c.strokeStyle = p.col
      c.lineWidth = 11 * k
      c.beginPath()
      c.ellipse(p.x, p.y - 8, (1 - k) * 87 * p.force + 6, (1 - k) * 59 * p.force + 6, 0, 0, tau)
      c.stroke()
    }
    for (const p of this.parts) {
      const r = (p.size * p.life) / p.max
      c.globalAlpha = clamp(r, 0, 1)
      if (p.shape === 'ray')
        line(c, p.color, r * 0.66, p.x, p.y, p.x + p.vx * 0.034, p.y + p.vy * 0.034)
      else if (p.shape === 'star') spark(c, p.x, p.y, r, p.color)
      else if (p.shape === 'paper')
        box(c, p.color, p.x, p.y, p.size, p.size * 0.7, 4 * Math.cos(p.theta + p.life * 11))
      else oval(c, p.color, p.x, p.y, r, r * 0.63)
    }
    if (this.flash) {
      c.globalAlpha = this.flash
      box(c, white, 0, 0, 1600, 900)
    }
    c.restore()
  }
}
