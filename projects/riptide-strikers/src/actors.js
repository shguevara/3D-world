import { KITS, clamp, len, sweet, charged } from './roster.js'
import {
  ink,
  white,
  yellow,
  aqua,
  proj,
  sx,
  sy,
  poly,
  line,
  oval,
  box,
  ramp,
  text,
  spark,
  tau,
  face,
  path
} from './draw.js'

const skins = [
  '#ffb770',
  '#dd884b',
  '#b96a37',
  '#ffbc76',
  '#ffddc3',
  '#ffac63',
  '#d58549',
  '#ffd89d'
]
const goalie = [
  { main: '#ffbd0a', light: '#ffe650', dark: '#c75700', trim: '#fd4119' },
  { main: '#bd49ea', light: '#f490ff', dark: '#7211a4', trim: '#50fbff' }
]
export function shadow(c, p, control, t) {
  const [x, y] = proj(p.x, p.y)
  const r = 29 * p.type.scale
  oval(c, '#00374730', x + 10, y + 3, r * 1.31, 12)
  oval(c, '#00254866', x, y, r, 9)
  if (control) {
    c.beginPath()
    c.ellipse(x, y - 1, 34, 15, 0, 0, tau)
    c.strokeStyle = ink
    c.lineWidth = 7
    c.stroke()
    c.strokeStyle = yellow
    c.lineWidth = 4
    c.stroke()
    if (p.cool) {
      c.beginPath()
      c.ellipse(x, y - 1, 34, 15, 0, -Math.PI / 2, -Math.PI / 2 + (tau * p.cool) / p.type.cool)
      c.strokeStyle = '#ef7419'
      c.stroke()
    }
  }
}
function arm(c, x, y, elbow, hand, col, skin, keeper) {
  line(c, ink, 14, x, y, ...elbow, ...hand)
  line(c, skin, 9, x, y, ...elbow, ...hand)
  line(c, col.main, 11, x, y, (x + elbow[0] * 2) / 3, (y + elbow[1] * 2) / 3)
  line(c, col.trim, 3, x - 3, y, (x + elbow[0] * 2) / 3 - 3, (y + elbow[1] * 2) / 3)
  oval(c, ink, ...hand, keeper ? 10 : 7.8)
  oval(c, keeper ? white : skin, ...hand, keeper ? 7.5 : 5.3)
}
function leg(c, x, knee, end, col, skin, team) {
  const shorts = team ? '#122361' : '#fffcf4'
  line(c, ink, 17, x, -20, ...knee, ...end)
  line(c, skin, 11, x, -20, ...knee, ...end)
  line(c, col.main, 11, knee[0] * 0.65 + end[0] * 0.35, knee[1] * 0.65 + end[1] * 0.35, ...end)
  line(c, shorts, 14, x, -20, x * 0.53 + knee[0] * 0.47, -11 + knee[1] * 0.45)
  const [a, b] = end
  c.save()
  c.translate(a, b)
  c.rotate(a < 0 ? 0.37 : -0.12)
  oval(c, ink, 2, 0, 11, 6.5)
  poly(c, '#213466', -6, 0, -4, -4, 2, -5, 10, 0)
  line(c, white, 2, -4, 1, 3, -2)
  line(c, col.trim, 2, -5, 3, 9, 3)
  c.restore()
}

export function runner(c, p, heads, t, pose, screen = null) {
  const k = p.keeper ? goalie[p.team] : KITS[p.team]
  const skin = skins[p.id]
  const [x, y] = screen ?? proj(p.x, p.y)
  const s = (screen?.[2] ?? 1 + p.y * 0.00021) * p.type.scale * 0.94
  const v = clamp(len(p.vx, p.vy) / 238, 0, 1)
  const run = Math.sin(p.stride) * v,
    hang = Math.abs(Math.cos(p.stride)) * v
  const kick = p.kick ? Math.sin((Math.PI * p.kick) / 0.32) : 0
  const slide = p.slide ? Math.min(1, p.slide * 15) : 0
  const tense = clamp(p.charge * 1.6, 0, 1)
  const leap = pose > 0 ? Math.sin(pose * Math.PI) ** 2 * 31 : 0
  const idle = Math.sin(t * 3 + p.id) * 1.3
  c.save()
  c.translate(x, y)
  c.scale(p.face * s, s)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  const hit = Math.min(1, p.stun * 7)
  c.translate(0, -leap - 2 - hang * 4 - hit * Math.abs(Math.sin(p.stun * 10)) * 15)
  if (hit || p.dive) {
    c.translate(0, -15)
    c.rotate(hit ? hit * (p.vx * p.face > 0 ? -1 : 1) * 1.38 : p.diveY * p.face * 1.18)
    c.translate(0, 12)
  }
  if (slide) c.translate(0, 4)
  const swing = slide ? 0 : run * 15
  const kneel = slide * 6 + (p.wind ? 6 : 0) + tense * 4
  const front = kick * 28 + slide * 33 - tense * 17
  const rise = kick * 26 + slide * 4 + tense * 9
  const up = leap * 0.43 + (p.dive ? 23 : 0) + hit * 16
  leg(
    c,
    -5,
    [-6 - swing * 0.44 + slide * 27, -12 - Math.max(0, -swing) * 0.45 + slide * 4],
    [-8 - swing + slide * 31, -3 - Math.max(0, swing) * 0.74],
    k,
    skin,
    p.team
  )
  leg(
    c,
    5,
    [7 + swing * 0.48 + front * 0.53, -13 - Math.max(0, swing) * 0.36 - rise * 0.37],
    [9 + swing + front, -3 - Math.max(0, -swing) * 0.72 - rise],
    k,
    skin,
    p.team
  )
  c.translate(0, -21 + kneel)
  c.rotate(
    v * 0.19 -
      kick * 0.38 -
      slide * 0.86 -
      tense * 0.23 +
      (p.wind ? 0.3 : 0) +
      (pose < 0 ? -0.32 : 0)
  )
  c.scale(p.role === 2 ? 1.19 : p.role === 1 ? 0.89 : 1, 1 + idle * 0.022)
  const pump = run * 13 - kick * 20 - slide * 18
  arm(
    c,
    9,
    -16,
    [13 + pump * 0.65, -7 - up],
    [17 + pump, -11 - up * 1.6 - tense * 13],
    k,
    skin,
    p.keeper
  )
  line(c, ink, 4, -12, 2, -15, -12, -11, -24, 9, -25, 15, -12, 12, 2, -12, 2)
  poly(c, k.main, -11, 1, -14, -13, -10, -23, 9, -24, 14, -14, 11, 1)
  poly(c, k.dark, -12, 1, -13, -17, -3, -19, -6, -10, 4, 1)
  poly(c, k.light, 8, -21, 11, -18, 13, -12, 10, -6)
  line(c, k.trim, 2.4, -11, -20, 8, -21)
  line(c, white, 2, -10, 0, 10, 0)
  c.save()
  c.scale(p.face, 1)
  text(c, p.type.number, 3 * p.face, -9, 16, white, 'center', -0.08, 1.6)
  c.restore()
  arm(
    c,
    -10,
    -15,
    [-17 - pump * 0.43, -6 - up],
    [-15 - pump, -7 - up * 1.63 - tense * 7],
    k,
    skin,
    p.keeper
  )
  c.translate(1, -19 + idle * 0.55)
  c.rotate(-0.09 + run * 0.043 + tense * 0.13 + (p.wind ? 0.17 : 0) + (pose < 0 ? 0.27 : 0))
  if (!p.role) {
    const col = p.team ? '#1374ff' : yellow
    poly(
      c,
      col,
      -15,
      -23,
      -38,
      -25 + run * 6,
      -49 - v * 6,
      -17 + idle * 5,
      -38,
      -19 + run * 6,
      -15,
      -18
    )
    poly(c, col, -17, -21, -41, -8 + run * 5, -28, -11 + run * 3)
  }
  face(c, heads, p.id, -3, 3, 52)
  c.restore()
  if (p.stun) {
    for (let j = 0; j < 3; j++) {
      const a = t * 7 + (j * tau) / 3
      spark(c, x + Math.sin(a) * 23, y - 56 + Math.cos(a) * 7, 6, yellow)
    }
  }
}
export function marker(c, p, current, t, bank = false) {
  const [x, y] = proj(p.x, p.y)
  const top = Math.max(139, y - (p.slide || p.stun ? 61 : 89 * p.type.scale) * (1 + p.y * 0.00021))
  if (current) {
    const a = top - 12 + Math.sin(t * 7) * 2
    poly(c, ink, x - 16, a - 9, x + 16, a - 9, x, a + 9)
    poly(c, yellow, x - 11, a - 7, x + 11, a - 7, x, a + 5)
    if (!p.charge) text(c, '1P', x, a - 21, 24, yellow, 'center', -0.12, 5)
  }
  if (p.charge) {
    const col = sweet(p.charge) ? yellow : charged(p.charge) ? p.type.color : aqua
    box(c, ink, x - 45, top - 37, 90, 14, 2)
    box(c, '#385575', x - 42, top - 34, 84, 8, 1)
    box(c, '#b69b3c', x + 3, top - 34, 17, 8, 1)
    box(c, col, x - 42, top - 34, (84 * p.charge) / 1.2, 8, 1)
    for (const dx of [3, 20]) line(c, white, 2, x + dx - 2, top - 22, x + dx + 2, top - 37)
    if (charged(p.charge))
      text(
        c,
        sweet(p.charge) ? 'PERFECT' : bank ? 'BANK' : p.type.skill.toUpperCase(),
        x,
        top - 52,
        22,
        col,
        'center',
        -0.13,
        5
      )
  }
  if (p.guard && !p.stun) {
    const u = x + p.dir * 22
    box(c, ink, u - 42, top - 33, 84, 26, 3)
    text(c, p.guard < 0 ? 'GUARD ↑' : 'GUARD ↓', u, top - 19, 18, yellow)
  }
  if (p.wind) {
    const size = 1.5 - p.wind * 2
    text(c, '!', x, top - 13, 33 * size, '#ffac23', 'center', -0.1, 6)
  }
}
export function football(c, b, t, screen = null) {
  const [x, y] = screen ?? proj(b.x, b.y)
  const z = screen ? 0 : b.z * 0.84
  const r = screen ? 16.7 * screen[2] : 16.7 * (1 + b.y * 0.000164) + Math.min(5, z * 0.034)
  if (z > 8) oval(c, '#00274669', x, y, r * (1 - z / 320), 6)
  if (z > 57) {
    line(c, '#ffffff79', 1.5, x, y, x, y - z)
    oval(c, '#fff9', x, y, 4, 2.5)
  }
  c.save()
  c.translate(x, screen ? y : y - z - 13)
  c.rotate(b.angle)
  const speed = Math.min(1, len(b.vx, b.vy) / 1150)
  c.scale((r / 16) * (1 + speed * 0.09), r / 16)
  oval(c, ink, 0, 0, 17.6)
  oval(c, ramp(c, -8, -11, 9, 15, white, white, '#99c9ed'), 0, 0, 15.3)
  const a = []
  for (let i = 0; i < 5; i++) {
    const t = (i * tau) / 5 - 0.9
    a.push(Math.cos(t) * 6.25, Math.sin(t) * 6.25)
    line(c, ink, 1.25, Math.cos(t) * 5, Math.sin(t) * 5, Math.cos(t) * 15.5, Math.sin(t) * 15.5)
    c.save()
    c.rotate(t)
    poly(c, ink, 10.9, 0, 13.5, -5.2, 16, -5.4, 16, 5.4, 13.5, 5.2)
    c.restore()
  }
  poly(c, ink, ...a)
  oval(c, '#ffffffa5', -6, -9, 3.5, 2)
  c.restore()
}
