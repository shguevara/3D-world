import { clamp, SIDE, HALF } from './roster.js'
import { ink, white, yellow, aqua, proj, line, oval, spark, poly, box, text, tau } from './draw.js'
import { gates, gateExit, bankLine, RAIL, FLIGHT } from './venues.js'
import { light } from './panorama.js'
const gold = '#ff9515',
  glow = '#5effdc',
  orchid = '#f567ff'

function target(c, x, y, col, r) {
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.strokeStyle = ink
  c.lineWidth = 7
  c.stroke()
  c.strokeStyle = col
  c.lineWidth = 3
  c.stroke()
  for (let d of [-1, 1]) {
    line(c, col, 3, x + d * r * 0.6, y, x + d * r * 1.35, y)
    line(c, col, 3, x, y + d * r * 0.6, x, y + d * r * 1.35)
  }
}
function guide(c, a, b, t, col = white) {
  c.save()
  c.setLineDash([5, 15])
  c.lineDashOffset = -t * 42
  line(c, ink + '8a', 8, ...a, ...b)
  line(c, col, 4, ...a, ...b)
  c.restore()
}
export function routeGuide(c, g, t) {
  const p = g.player
  if (!g.bankAim || !p.charge) return
  const route = bankLine(p, g.aim, g.venue)
  const turn = proj(route.hit, route.wall, 10)
  const to = route.gate ? proj(gates[1].x, gates[1].y) : proj(p.dir * HALF, route.target, 21)
  guide(c, proj(route.x, route.y, 12), turn, t)
  if (!route.gate) guide(c, turn, to, t, yellow)
  target(c, ...turn, yellow, 15)
  target(c, ...to, white, 15)
}
function rails(c, t) {
  for (let d of [-1, 1]) {
    const a = proj(-RAIL, d * SIDE),
      b = proj(RAIL, d * SIDE)
    const y = a[1] + d * 5
    line(c, '#ff66323b', 40, a[0], y, b[0], y)
    line(c, '#371531', 19, a[0], y, b[0], y)
    line(c, '#e95017', 15, a[0], y, b[0], y)
    line(c, gold, 9, a[0], y, b[0], y)
    line(c, '#fff569', 4, a[0], y, b[0], y)
    for (let j = 0; j <= 22; j++) {
      const x = a[0] + ((b[0] - a[0]) * j) / 22
      if (!j || j === 22) {
        oval(c, ink, x, y, 13)
        oval(c, yellow, x, y, 9)
        spark(c, x, y, 7)
        continue
      }
      const a1 = (t * 1.3 + j * 0.13) % 1
      c.globalAlpha = 0.38 + 0.56 * a1
      line(c, '#fffa94', 3, x - 6, y - d * 9, x, y - d * (15 + 5 * a1), x + 6, y - d * 9)
      if (j % 4 === 0) spark(c, x, y, 5 + a1 * 5)
    }
    c.globalAlpha = 1
  }
}
function vortex(c, side, t, lift) {
  const [x, y] = proj(gates[side].x, gates[side].y)
  const active = lift && lift.side !== side
  const col = active ? yellow : side ? orchid : glow
  const dir = side ? -1 : 1
  c.save()
  c.translate(x, y)
  c.scale(1, 0.74)
  light(c, 0, 0, 98, col + '75')
  oval(c, '#020d40ad', 0, 0, 61)
  for (let j = 0; j < 4; j++) {
    const v = []
    for (let i = 0; i < 22; i++) {
      const f = i / 21
      const angle = ((j * tau) / 4 + f * 2.82 - t * 2.5) * dir,
        r = 63 - 58 * f
      v.push(Math.cos(angle) * r, Math.sin(angle) * r)
    }
    line(c, col + '63', 12, ...v)
    line(c, col, 4, ...v)
    spark(c, v[4], v[5], 5)
  }
  c.beginPath()
  c.arc(0, 0, 63, 0, tau)
  c.strokeStyle = col
  c.lineWidth = 3
  c.stroke()
  for (let j = 0; j < 12; j++) {
    const a = (j * tau) / 12 - t
    c.beginPath()
    c.arc(0, 0, 70, a, a + 0.26)
    c.strokeStyle = j % 2 ? white : col
    c.lineWidth = 3
    c.stroke()
  }
  c.rotate(Math.atan2(-gates[side].y, -gates[side].x))
  for (let j = 0; j < 2; j++) {
    const u = 9 + 15 * j
    line(c, ink, 10, u - 13, -13, u, 0, u - 13, 13)
    line(c, white, 5, u - 13, -13, u, 0, u - 13, 13)
  }
  c.restore()
  if (active) {
    const p = gateExit(lift.side)
    guide(c, [x, y], proj(p.x + p.dx * 159, p.y + p.dy * 159), t, yellow)
    const u = clamp(lift.time / FLIGHT, 0, 1)
    c.beginPath()
    c.ellipse(x, y, 75, 55, 0, -Math.PI * 0.5, tau * u - Math.PI * 0.5)
    c.strokeStyle = yellow
    c.lineWidth = 6
    c.stroke()
    const msg = side ? 'ATTACK' : 'DEFEND'
    box(c, ink, x - 48, y - 84, 96, 29, 4)
    text(c, msg, x, y - 70, 22, side ? yellow : '#ff8d78')
  }
}
export function fieldLights(c, g, t, still) {
  if (!g.venue) return
  c.save()
  c.lineCap = 'round'
  if (g.venue === 1) rails(c, t)
  else {
    for (let i = 0; i < 2; i++) vortex(c, i, t, g.ball.lift)
    if (!still) {
      c.beginPath()
      for (let i = 0; i < 99; i++) {
        const x = (((i * 771 - t * 216) % 1680) + 1680) % 1680,
          y = (i * 183.7 + t * 845) % 940
        c.moveTo(x, y)
        c.lineTo(x - 5, y + 18)
      }
      c.lineWidth = 1.7
      c.strokeStyle = '#a2efff37'
      c.stroke()
      for (let i = 0; i < 26; i++) {
        const u = (i * 0.152 + t * 2) % 1
        const x = 161 + ((i * 531) % 1270),
          y = 229 + ((i * 229) % 544)
        c.beginPath()
        c.ellipse(x, y, 12 * u, 5 * u, 0, 0, tau)
        c.lineWidth = 1
        c.strokeStyle = '#d1faff63'
        c.globalAlpha = 1 - u
        c.stroke()
      }
      c.globalAlpha = 1
    }
  }
  for (let j = 0; j < 4; j++) {
    const x = [175, 345, 1255, 1425][j],
      y = j === 0 || j === 3 ? 44 : 86
    light(c, x, y, 67, g.venue === 2 ? '#52ebff9f' : '#fff4a7b2')
    spark(c, x + 4, y, 8 + 4 * Math.sin(t * 4 + j))
  }
  c.restore()
}

// Animated celebration lights use the match clock. They never move the field.
export function pyros(c, g, still) {
  if (still || g.phase !== 'goal' || g.practice) return
  const age = 2.32 - g.wait
  c.save()
  for (let i = 0; i < 6; i++) {
    const f = age - 0.12 - (i % 3) * 0.36
    if (f <= 0 || f > 1.05) continue
    const x = [285, 464, 160, 1315, 1136, 1440][i],
      y = [130, 238, 346][i % 3]
    const col = [yellow, aqua, '#ff638a'][i % 3]
    const r = 124 * (1 - Math.exp(-f * 4.3))
    c.globalAlpha = 1 - f / 1.05
    for (let j = 0; j < 26; j++) {
      const a = (j * tau) / 26 + i
      const u = Math.cos(a) * r,
        v = Math.sin(a) * r
      line(
        c,
        j % 2 ? col : white,
        3,
        x + u * 0.66,
        y + v * 0.66 + 45 * f * f,
        x + u,
        y + v + 83 * f * f
      )
      if (j % 3 === 1) spark(c, x + u, y + v + 83 * f * f, 6, col)
    }
  }
  c.restore()
}
