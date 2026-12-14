// Wide illustrations shared by the tour posters, match and orbit camera.
// All marks are drawn once into a 3:1 background at the same horizon as the bay.
import { buffer, line, box, poly, oval, ramp, spark, tau } from './draw.js'
import { random } from './roster.js'

export function light(c, x, y, r, col) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, col)
  g.addColorStop(1, col.slice(0, 7) + '00')
  oval(c, g, x, y, r)
}
function wheel(c, x, y, r) {
  const point = (t, f = 1) => [x + r * f * Math.cos(t), y + r * f * Math.sin(t)]
  c.lineCap = 'round'
  for (let i = 0; i < 3; i++) {
    c.beginPath()
    c.arc(x, y, r * [1, 0.86, 0.24][i], 0, tau)
    c.strokeStyle = '#602251'
    c.lineWidth = 8
    c.stroke()
    c.strokeStyle = '#ffc452'
    c.lineWidth = 2.6
    c.stroke()
  }
  for (let i = 0; i < 24; i++) {
    const t = (i * tau) / 24
    const [u, v] = point(t)
    const col = ['#ff6f3a', '#ffd43b', '#f9a2ab', '#48ffff'][i % 4]
    line(c, '#6c2449', 2.5, ...point(t, 0.13), u, v, ...point(t + tau / 24, 0.86))
    line(c, '#ffbf77', 1, ...point(t, 0.2), ...point(t, 0.82))
    box(c, '#4b2359', u - 9, v - 3, 19, 18)
    box(c, col, u - 8, v, 16, 8)
    box(c, '#feeaa1', u - 5, v + 1, 4, 6)
    oval(c, '#fff8a7', u, v - 3, 3)
  }
  for (const d of [-1, 1]) {
    line(c, '#591348', 16, x, y, x + d * r * 0.49, 423)
    line(c, '#fb5c44', 4, x, y, x + d * r * 0.49, 423)
  }
  oval(c, '#571244', x, y, 25)
  spark(c, x, y, 20, '#ffda52')
}
function palm(c, x, size, dir) {
  c.save()
  c.translate(x, 427)
  c.scale(size * dir, size)
  c.lineCap = 'round'
  const shade = '#322051'
  c.beginPath()
  c.moveTo(0, 0)
  c.bezierCurveTo(-19, -55, 10, -120, 36, -149)
  c.bezierCurveTo(19, -110, -5, -46, 14, 0)
  c.fillStyle = shade
  c.fill()
  c.translate(34, -144)
  for (const [a, len] of [
    [2.78, 69],
    [3.36, 85],
    [3.98, 80],
    [4.44, 69],
    [5.36, 91],
    [6.01, 99],
    [6.55, 75],
    [7.3, 53]
  ]) {
    c.save()
    c.rotate(a)
    c.scale(len / 90, a < 4.7 ? -1 : 1)
    c.beginPath()
    c.moveTo(-4, 4)
    c.quadraticCurveTo(41, -36, 90, 22)
    c.lineTo(65, 11)
    for (let i = 6; i > 0; i--) {
      const k = (i - 4) * 2
      c.lineTo(i * 10, 3 + k * k * 0.21)
      c.lineTo(i * 10 - 5, 10 + k * k * 0.12)
    }
    c.fill()
    c.restore()
  }
  c.restore()
}
function tower(c, x, y, w, r, night) {
  const a = night ? '#161648' : '#612257'
  const b = night ? '#27217a' : '#913257'
  const glow = night
    ? ['#10efff', '#909aff', '#ff65e7', '#ffac65']
    : ['#ffdb68', '#ff7b4e', '#ffdcc2', '#ffa260']
  const border = glow[Math.floor(r() * glow.length)]
  box(c, a, x, y, w, 424 - y)
  box(c, b, x, y, w * 0.26, 424 - y)
  if (r() < 0.58) {
    box(c, a, x + 0.2 * w, y - 10, 0.57 * w, 10)
    line(c, a, 3, x + 0.35 * w, y, x + 0.35 * w, y - 34)
    oval(c, '#ff5163', x + 0.35 * w, y - 34, 2.3)
  }
  for (let i = y + 9; i < 415; i += 9) {
    if (r() < 0.2) continue
    for (let j = x + 4; j < x + w - 3; j += 8)
      if (r() < 0.39) box(c, glow[Math.floor(r() * glow.length)] + 'be', j, i, 5, 3.5)
  }
  if (night && r() < 0.72) {
    box(c, border, x, y, w, 3)
    box(c, border, x + w - 5, y, 3, (406 - y) * r())
    box(c, border + '3d', x + w - 12, y, 14, (412 - y) * r())
  }
}
function spire(c, x, scale) {
  c.save()
  c.translate(x, 423)
  c.scale(scale, scale)
  line(c, '#27133e', 7, 0, -144, 0, -325)
  line(c, '#ff5383', 3, 0, -180, 0, -328)
  for (let d of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      const h = j * 36,
        w = 12 + j * j * 2.9,
        w2 = 12 + (j + 1) ** 2 * 2.9
      line(c, '#43165a', 7, d * w, -180 + h, -d * w2, -144 + h)
      line(c, '#ff70b6', 2, d * w, -180 + h, -d * w2, -144 + h)
      line(c, '#210e48', 11, d * w, -180 + h, d * w2, -144 + h)
      line(c, '#ff4c99', 6, d * w, -180 + h, d * w2, -144 + h)
      oval(c, '#ffeda1', d * w, -180 + h, 3.3)
    }
    line(c, '#fd5778', 5, d * 15, -180, 0, -290)
  }
  for (const [y, w] of [
    [-129, 35],
    [-188, 40],
    [-234, 17]
  ]) {
    box(c, '#241255', -w, y, w * 2, 14)
    box(c, '#4efaff', -w - 2, y, 2 * w + 4, 4)
    box(c, '#ffb8df', -w - 1, y + 10, w * 2 + 2, 2)
    for (let i = 1 - w; i < w; i += 7) box(c, '#f9dba1', i, y + 5, 3, 4)
  }
  light(c, 0, -327, 43, '#ff287a98')
  spark(c, 0, -328, 9, '#fffac1')
  c.restore()
}
export function panorama(id) {
  const c = buffer(2172, 724),
    n = id === 2,
    r = random(92 + id),
    sun = n ? 634 : 1454
  box(
    c,
    n
      ? ramp(c, 0, 0, 0, 433, '#020a34', '#171377', '#692797', '#ff318b')
      : ramp(c, 0, 0, 0, 418, '#491976', '#c73083', '#ff6b54', '#ffca53'),
    0,
    0,
    2172,
    724
  )
  light(c, sun, 268, 429, n ? '#309efaaf' : '#fff24dbf')
  if (n) {
    for (let i = 0; i < 700; i++) {
      const x = r() * 2172,
        y = r() * 300
      oval(c, '#e3efffb2', x, y, r() * 1.55)
      if (i % 48 === 0) spark(c, x, y, 4)
    }
  }
  const cy = n ? 235 : 316
  oval(c, n ? '#e5fffd' : '#fff6a0', sun, cy, n ? 63 : 99)
  if (n) {
    oval(c, '#3642ba', sun - 21, cy - 12, 56)
    light(c, sun + 25, cy - 17, 116, '#51bff591')
  } else {
    for (let j = 0; j < 8; j++) box(c, '#ff9a40', sun - 100, cy + 4 + j * 10, 200, 1 + j * 1.1)
  }
  for (let i = 0; i < 96; i++) {
    const x = r() * 2172,
      y = 65 + r() * 309,
      l = 55 + r() * 272
    const k = n ? '#35329861' : i % 2 ? '#ffba7159' : '#ff5c6755'
    poly(
      c,
      k,
      x,
      y,
      x + l * 0.25,
      y - 3,
      x + l * 0.47,
      y - 11,
      x + l * 0.75,
      y - 5,
      x + l,
      y - 4,
      x + l * 0.47,
      y + 3
    )
    line(c, n ? '#588aff3c' : '#ffdfa38f', 1 + r() * 2, x + l * 0.25, y + 2, x + l * 0.78, y - 1)
  }
  for (let j = 0; j < 3; j++) {
    let v = [0, 435]
    for (let i = 0; i < 222; i++) {
      const y = 337 + j * 24 + Math.cos(i * 0.11 + j) * 20 + Math.sin(i * 0.03) * 27 - r() * 11
      v.push(i * 10, y)
    }
    poly(
      c,
      (n ? ['#5e36ad', '#442186', '#2d1864'] : ['#dd5264', '#b43664', '#7d2464'])[j],
      ...v,
      2172,
      435
    )
  }
  for (let layer = 0; layer < 2; layer++) {
    for (let x = -25; x < 2172; ) {
      const w = 17 + r() * 52
      const limit = n ? (Math.abs(x - sun) < 118 ? 110 : 205) : Math.abs(x - sun) < 120 ? 50 : 89
      const y = 410 - r() * limit * (layer ? 0.52 : 1)
      tower(c, x, y, w, r, n)
      x += w - 2
    }
    if (!layer) {
      if (n) {
        spire(c, 1647, 0.91)
        spire(c, 934, 0.63)
      } else {
        wheel(c, 515, 313, 129)
        wheel(c, 1922, 336, 78)
      }
    }
  }
  for (let i = 0; i < 145; i++) {
    const x = i * 15,
      y = 407 + Math.cos(i * 0.21) * 8
    line(c, n ? '#03b9ff' : '#982451', 2, x, y, x + 15, 407 + Math.cos((i + 1) * 0.21) * 8)
    oval(c, i % 2 ? '#ffe591' : '#ffeeff', x, y, 3)
    if (i % 6 === 0) light(c, x, y, 18, '#ffdab270')
  }
  if (!n)
    for (const [x, k, d] of [
      [9, 1.46, 1],
      [196, 0.86, -1],
      [300, 1.07, -1],
      [847, 0.68, 1],
      [1689, 0.71, -1],
      [2078, 1.37, 1],
      [2160, 0.85, -1]
    ])
      palm(c, x, k, d)
  box(
    c,
    n
      ? ramp(c, 0, 415, 0, 724, '#2a287e', '#0c2973', '#071142')
      : ramp(c, 0, 415, 0, 724, '#d74d72', '#813079', '#441c76'),
    0,
    415,
    2172,
    309
  )
  box(c, n ? '#56d7ff' : '#fff0a2', 0, 415, 2172, 3)
  for (let j = 0; j < 14000; j++) {
    const y = r(),
      x = r() * 2172
    const k = (Math.sin(x * 0.038) + Math.cos(x * 0.012)) * 0.28 + 0.56
    const col = n
      ? ['#1fbffe', '#ab8ff6', '#ff3fb1', '#066dcd']
      : ['#ff8460', '#f6b568', '#e35282', '#ff8daf']
    c.globalAlpha = r() * (0.2 + k * 0.68) * (1 - 0.65 * y)
    box(
      c,
      Math.abs(x - sun) < 62 + r() * 141 ? '#fff4aa' : col[Math.floor((x + 90 * r()) / 118) % 4],
      x,
      418 + y * 306,
      2 + r() * (16 + 34 * y),
      0.5 + y * 2,
      3
    )
  }
  c.globalAlpha = 1
  for (let i = 0; i < 90; i++) spark(c, r() * 2172, 423 + r() * 280, 1 + 4 * r())
  return c.canvas
}
