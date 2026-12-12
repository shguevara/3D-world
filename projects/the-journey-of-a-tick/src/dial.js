import * as T from 'three'
import {
  PI,
  TAU,
  sin,
  cos,
  rad,
  group,
  mesh,
  disc,
  ring,
  bead,
  shape,
  polish,
  canvas,
  texture,
  random,
  metal,
} from './craft.js'
import { axes } from './layout.js'

const radius = 2.705,
  ink = '#0b1621'
function dialMap() {
  const N = 2048,
    c = canvas(N),
    h = canvas(N),
    rand = random()
  const image = c.createImageData(N, N),
    heights = h.createImageData(N, N)
  const scale = N / (radius * 2),
    mx = axes.fourth[0]
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = (i - N / 2) / scale,
        y = (j - N / 2) / scale
      const r = Math.sqrt(x * x + y * y)
      const r2 = Math.sqrt((x - mx) ** 2 + y * y)
      const k = (i + j * N) * 4
      const grain = rand() + rand() + rand() - 1.5
      const sub = r2 < 0.746
      const edge = r > 2.136 ? (r - 2.136) / 0.569 : 0
      let base = grain * 23,
        height = grain * 37
      if (sub) {
        const engine = sin(r2 * 533),
          a = Math.atan2(y, x - mx)
        base +=
          engine * 11 + 10 * cos(a * 2 + 1.25) + 6 * sin(6 * a) - 47 * Math.max(0, (r2 - 0.612) / 0.134) ** 2
        height += engine * 49 - 34
      } else if (r < 1.777) {
        const U = (x + y) * 54 + 0.33 * sin((x - y) * 48),
          V = (x - y) * 96
        const hatch = sin(U) + 0.52 * sin(2 * U) + 0.2 * sin(3 * U)
        base += hatch * 32 + sin(V) * 11 + cos(U - V) * 12 + grain * 10 + 3
        height += cos(U) * 47 + cos(V) * 18 + sin(U * 2) * 27
      } else {
        base += 6 * sin(r * 822) + 4 * cos(Math.atan2(y, x) * 2 + 2)
        height += 9 * sin(r * 822)
      }
      // Baked occlusion beneath the rehaut and above the recessed subdial.
      base += -117 * edge ** 3 - 8 * edge + 3 + (4 * y) / radius + (8 * x) / radius - 32 * (y / radius) ** 6
      if (!sub && r2 < 0.824) base -= 25 * (1 - (r2 - 0.746) / 0.078)
      const tone = sub ? [231, 211, 186] : [220, 202, 182]
      for (let l = 0; l < 3; l++) {
        image.data[k + l] = tone[l] + base
        heights.data[k + l] = 128 + height
      }
      image.data[k + 3] = heights.data[k + 3] = 255
    }
  c.putImageData(image, 0, 0)
  h.putImageData(heights, 0, 0)
  c.translate(N / 2, N / 2)
  c.scale(scale, scale)
  function circle(r, color, width) {
    c.beginPath()
    c.arc(0, 0, r, 0, TAU)
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke()
  }
  function track(outer, inner, small = false) {
    circle(outer, ink, small ? 0.011 : 0.017)
    circle(inner, ink, small ? 0.011 : 0.017)
    c.fillStyle = ink
    for (let i = 0; i < 60; i++) {
      const mark = i % 5 === 0,
        w = small ? (mark ? 0.018 : 0.008) : mark ? 0.058 : 0.018
      const len = outer - inner + (mark ? (small ? 0.083 : 0.054) : 0)
      c.fillRect(-w / 2, -outer, w, len)
      c.rotate(TAU / 60)
    }
  }
  function number(s, x, y, sz, squeeze = 1) {
    c.save()
    c.translate(x, y)
    c.scale(0.001 * squeeze, 0.001)
    c.transform(1, 0, -0.085, 1, 0, 0)
    c.font = '500 ' + Math.round(sz * 1000) + 'px "Libre Baskerville",Georgia,serif'
    c.textAlign = 'center'
    const baseline = c.measureText('8').actualBoundingBoxAscent / 2
    c.fillStyle = ink
    c.fillText(s, 0, baseline)
    c.lineWidth = sz < 0.2 ? 5 : 3
    c.strokeStyle = ink
    c.strokeText(s, 0, baseline)
    c.restore()
  }
  circle(1.779, '#846342', 0.009)
  circle(1.791, '#fff1d9', 0.016)
  circle(1.813, '#a38a6b', 0.009)
  track(2.632, 2.505)
  for (let i = 1; i <= 12; i++) {
    if (i === 9) continue
    const a = (i * TAU) / 12
    number(String(i), 2.13 * sin(a), -2.13 * cos(a), i >= 10 ? 0.505 : 0.545, i >= 10 ? 0.962 : 1.06)
  }
  c.save()
  c.translate(mx, 0)
  for (const [r, col, w] of [
    [0.782, '#fff3d4', 0.016],
    [0.772, '#765a3c', 0.012],
    [0.753, '#b9a384', 0.024],
    [0.741, '#473728', 0.008],
  ])
    circle(r, col, w)
  track(0.712, 0.656, true)
  for (let i = 0; i < 4; i++)
    number(['60', '15', '30', '45'][i], 0.536 * sin((PI * i) / 2), -0.536 * cos((PI * i) / 2), 0.153)
  c.restore()
  c.save()
  c.scale(0.001, 0.001)
  c.font = '500 36px "DM Sans",sans-serif'
  c.letterSpacing = '8px'
  c.fillStyle = '#64523f'
  c.textAlign = 'center'
  c.fillText('M A N U A L       •       W I N D', 0, 2440)
  c.restore()
  return { map: texture(c), bumpMap: texture(h, false) }
}
function shadow(parent, points, z, scale, blur = 0.038) {
  const c = canvas(768)
  c.translate(384, 384)
  c.scale(768 / scale, -768 / scale)
  c.fillStyle = '#140e0d'
  c.filter = 'blur(' + Math.round((768 / scale) * blur) + 'px)'
  c.beginPath()
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
  c.closePath()
  c.fill()
  const mat = new T.MeshBasicMaterial({
    transparent: true,
    map: texture(c),
    opacity: 0.52,
    depthWrite: false,
  })
  const plane = mesh(parent, new T.PlaneGeometry(scale, scale), mat, 0.04, -0.057, z)
  return plane
}
// Folded lancet hands. The two facets catch different reflection cards.
function lance(g, m, length, width, z, bulge) {
  const points = [
    [0, -0.084],
    [width * 0.5, 0.22],
    [width, bulge],
    [width * 0.16, length * 0.916],
    [0, length],
  ]
  const line = points.concat(
    points
      .slice(1, -1)
      .reverse()
      .map(([x, y]) => [-x, y])
  )
  shape(g, m.ink, line, 0.018, z, 0.004)
  const p = [],
    uv = []
  for (const side of [-1, 1]) {
    for (let i = 0; i < points.length - 1; i++) {
      const [x, y] = points[i],
        [u, v] = points[i + 1]
      const h = i === 0 ? 0 : 0.04,
        t = i === points.length - 2 ? 0 : 0.04
      const quad = [
        [0, y, h],
        [x * side, y, 0],
        [u * side, v, 0],
        [0, v, t],
      ]
      for (const j of side > 0 ? [0, 1, 2, 2, 3, 0] : [2, 1, 0, 0, 3, 2]) {
        p.push(...quad[j])
        uv.push(0, 0)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.computeVertexNormals()
  mesh(g, geo, metal(0x074570, 0.22, 0.89, { side: T.DoubleSide }), 0, 0, z + 0.013)
  return line
}
export function face(root, m) {
  const dial = group(root, 0, 0, 0, 'dial')
  const hands = group(root, 0, 0, 0, 'hands')
  disc(dial, m.brass, radius, 0.042, 0, 0, 0.617, 0.008, 192)
  const parchment = metal(0xfffefa, 0.67, 0.18, { ...dialMap(), bumpScale: 0.015 })
  mesh(dial, new T.CircleGeometry(radius, 256), parchment, 0, 0, 0.64)
  bead(dial, m.bright, 0.765, ...axes.fourth, 0.644, 128)
  bead(dial, m.bronze, 0.747, ...axes.fourth, 0.643, 128)
  const hour = group(hands),
    minute = group(hands),
    seconds = group(hands, ...axes.fourth)
  const a = lance(hour, m, 1.875, 0.123, 0.778, 0.885)
  const b = lance(minute, m, 2.567, 0.084, 0.848, 1.416)
  const c = [
    [0, 0.706],
    [0.017, 0.565],
    [0.023, -0.157],
    [0.041, -0.258],
    [0, -0.346],
    [-0.041, -0.258],
    [-0.023, -0.157],
    [-0.017, 0.565],
  ]
  shape(seconds, m.blue, c, 0.022, 0.707, 0.003)
  disc(seconds, m.ink, 0.096, 0.036, 0, 0, 0.722)
  ring(seconds, m.blue, 0.083, 0.031, 0.017, 0, 0, 0.748)
  disc(seconds, m.bright, 0.032, 0.035, 0, 0, 0.747)
  const shades = [
    shadow(hands, a, 0.65, 5, 0.05),
    shadow(hands, b, 0.651, 5.7, 0.047),
    shadow(hands, c, 0.652, 1.63, 0.019),
  ]
  shades[2].position.set(-1.53, -0.031, 0.652)
  disc(hands, m.ink, 0.182, 0.196, 0, 0, 0.793, 0.022)
  ring(hands, m.blue, 0.165, 0.068, 0.06, 0, 0, 0.884, 0.014)
  bead(hands, m.blue, 0.128, 0.015, 0, 0, 0.915)
  disc(hands, m.bright, 0.069, 0.035, 0, 0, 0.907)
  disc(hands, m.ink, 0.041, 0.017, 0, 0, 0.926)
  return {
    dial,
    hands,
    update: (s) => {
      hour.rotation.z = shades[0].rotation.z = -rad * s.a.hour
      minute.rotation.z = shades[1].rotation.z = -rad * s.a.minute
      seconds.rotation.z = shades[2].rotation.z = -rad * s.a.seconds
    },
  }
}
