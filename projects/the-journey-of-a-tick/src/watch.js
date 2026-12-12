import * as T from 'three'
import {
  TAU,
  PI,
  cos,
  sin,
  rad,
  group,
  mesh,
  disc,
  ring,
  bead,
  lathe,
  surface,
  pipe,
  polish,
  canvas,
  texture,
  random,
  metal,
} from './craft.js'
import { face } from './dial.js'

function leather() {
  const c = canvas(512),
    h = canvas(512),
    rand = random()
  const grid = Float32Array.from({ length: 512 * 512 }, () => rand())
  const pixels = c.createImageData(512, 512),
    height = h.createImageData(512, 512)
  const noise = (x, y, n) => {
    const a = Math.floor(x * n),
      b = Math.floor(y * n)
    let u = x * n - a,
      v = y * n - b
    u *= u * (3 - 2 * u)
    v *= v * (3 - 2 * v)
    const g = (i, j) => grid[((a + i) & (n - 1)) + 512 * ((b + j) & (n - 1))]
    return (g(0, 0) * (1 - u) + g(1, 0) * u) * (1 - v) + (g(0, 1) * (1 - u) + g(1, 1) * u) * v
  }
  for (let j = 0; j < 512; j++)
    for (let i = 0; i < 512; i++) {
      const x = i / 512,
        y = j / 512,
        k = (j * 512 + i) * 4
      let a = x + 0.016 * noise(x, y, 32),
        b = y + 0.022 * noise(x, y, 64)
      const grain = noise(x, y, 256) * 0.33 + noise(a, b, 128) * 0.42 + noise(a, b, 64) * 0.53
      const cracks = Math.pow(1 - Math.abs(2 * noise(a, b, 32) - 1), 9)
      const edge = Math.abs(x - 0.5) * 2
      const l =
        grain * 37 +
        rand() * 16 -
        25 +
        noise(a, b, 8) * 19 -
        17 * cracks -
        22 * Math.exp(-(((edge - 0.889) / 0.014) ** 2)) -
        31 * edge ** 18
      for (let q = 0; q < 3; q++) {
        pixels.data[k + q] = [73, 36, 19][q] + l * [1, 0.74, 0.56][q]
        height.data[k + q] =
          88 + grain * 96 - cracks * 63 + rand() * 32 - 70 * Math.exp(-(((edge - 0.889) / 0.014) ** 2))
      }
      pixels.data[k + 3] = height.data[k + 3] = 255
    }
  c.putImageData(pixels, 0, 0)
  h.putImageData(height, 0, 0)
  const map = texture(c),
    bumpMap = texture(h, false)
  map.repeat.y = bumpMap.repeat.y = 3.4
  return metal(0xb7a496, 0.385, 0, { map, bumpMap, bumpScale: 0.14, side: T.DoubleSide })
}
function strap(g, m) {
  const hide = leather(),
    thread = metal(0xd0935b, 0.71, 0.08),
    lining = metal(0x382116, 0.68, 0.07, { side: T.DoubleSide })
  for (const sign of [1, -1]) {
    const band = group(g)
    if (sign < 0) band.rotation.z = PI
    function point(u, t, off = 0) {
      const x = u * 2 - 1,
        e = Math.abs(x),
        a = t * PI * 0.95
      const padded =
        0.075 * cos((x * PI) / 2) - 0.073 * Math.exp(-(((e - 0.845) / 0.085) ** 2)) - 0.089 * e ** 32
      const v = off + padded - 0.04 * Math.exp(-t * 21)
      return [x * (1.493 - 0.19 * t), 3.12 + (2.88 + v) * sin(a), -0.105 - 3.49 * (1 - cos(a)) + v * cos(a)]
    }
    mesh(
      band,
      surface(80, 64, (u, v) => point(u, v), false),
      hide
    )
    mesh(
      band,
      surface(36, 52, (u, v) => point(u, v, -0.306), false),
      lining
    )
    for (const side of [0, 1]) {
      mesh(
        band,
        surface(4, 64, (u, t) => point(side, t, -u * 0.306), false),
        lining
      )
      const x = side ? 0.918 : 0.082
      for (let i = 0; i < 25; i++) {
        const t = i / 25
        const points = [-0.002, 0.004, 0.014, 0.026, 0.031].map((d, j) =>
          point(x, t + d, [-0.016, 0.012, 0.019, 0.013, -0.016][j])
        )
        pipe(band, thread, points, 0.018, 7)
      }
    }
    disc(band, hide, 0.243, 2.977, 0, 3.135, -0.2, 0.039, 64).rotation.y = PI / 2
    for (const side of [-1, 1]) {
      const x = 1.236 * side
      pipe(
        band,
        thread,
        [
          [x, 3.143, 0.061],
          [x, 3.194, 0.075],
          [x, 3.266, 0.053],
          [x, 3.307, 0.073],
        ],
        0.019,
        10
      )
    }
    disc(band, m.steel, 0.066, 3.52, 0, 3.135, -0.18).rotation.y = PI / 2
  }
  polish(g)
}
function horns(g, m) {
  // Tapered lugs with a polished bevel along the brushed top plane.
  const section = [
    [0, -0.87],
    [0.07, -1],
    [0.89, -1],
    [1, -0.86],
    [1, 0.62],
    [0.96, 0.8],
    [0.84, 0.989],
    [0.77, 1],
    [0.12, 1],
    [0.05, 0.94],
    [0, 0.8],
    [0, -0.87],
  ]
  const lug = surface(section.length - 1, 54, (u, t, i) => {
    const [f, h] = section[i]
    const y = 1.68 + 1.82 * t
    const inner = Math.max(1.499, Math.sqrt(Math.max(0, 2.81 ** 2 - y * y)))
    const outer = 1.89 + 0.604 * (1 - t) ** 1.7
    const z = 0.086 - 0.337 * t * t + 0.07 * (1 - t)
    return [inner + (outer - inner) * f, y, z + h * (0.425 - 0.18 * t ** 4)]
  })
  const brushed = metal(0x9298a2, 0.285, 0.97, {
    bumpMap: m.nickel.bumpMap,
    bumpScale: 0.255,
    side: T.DoubleSide,
  })
  for (const x of [-1, 1])
    for (const y of [-1, 1]) {
      const horn = group(g)
      horn.scale.set(x, y, 1)
      mesh(horn, lug, brushed)
      const pts = []
      for (let j = 0; j < 11; j++) {
        const t = j / 10
        pts.push([
          1.87 + 0.592 * (1 - t) ** 1.7,
          1.68 + 1.82 * t,
          0.086 - 0.337 * t * t + 0.07 * (1 - t) + 0.82 * (0.425 - 0.18 * t ** 4),
        ])
      }
      pipe(horn, m.steel, pts, 0.018)
    }
}
function crown(g, m) {
  const core = group(g)
  core.rotation.y = PI / 2
  disc(core, m.steel, 0.269, 0.45, 0, 0, -0.278, 0.031, 72)
  ring(core, m.dark, 0.33, 0.1, 0.099, 0, 0, -0.288)
  bead(core, m.steel, 0.305, 0.029, 0, 0, -0.329)
  const prof = [
    [0.32, -0.268],
    [0.47, -0.245],
    [0.553, -0.201],
    [0.585, -0.135],
    [0.589, 0.106],
    [0.574, 0.17],
    [0.541, 0.221],
    [0.502, 0.257],
    [0.46, 0.27],
  ]
  const flutes = surface(28 * 10, prof.length - 1, (u, v, i, j) => {
    const a = TAU * u,
      [r, z] = prof[j]
    const cut = 0.022 * (1 + Math.cos(a * 28)) ** 1.5 * sin(v * PI) ** 0.25
    return [(r - cut) * cos(a), (r - cut) * sin(a), z]
  })
  mesh(core, flutes, m.steel)
  disc(core, m.nickel, 0.461, 0.043, 0, 0, 0.25, 0.017)
  bead(core, m.steel, 0.433, 0.014, 0, 0, 0.27)
  disc(core, m.steel, 0.391, 0.067, 0, 0, 0.257, 0.031)
  polish(g)
}
export function exterior(root, m) {
  const body = group(root, 0, 0, 0, 'case')
  const band = group(root, 0, 0, 0, 'strap')
  const button = group(root, 3.331, 0, 0.05, 'crown')
  // Case middle, rolled bezel, stepped rehaut and a separate back.
  lathe(
    body,
    m.steel,
    [
      [2.637, -0.566],
      [2.78, -0.565],
      [2.847, -0.544],
      [2.914, -0.469],
      [2.962, -0.394],
      [2.985, -0.294],
      [2.993, 0.244],
      [2.984, 0.318],
      [2.939, 0.411],
      [2.886, 0.481],
      [2.796, 0.52],
      [2.663, 0.495],
      [2.637, 0.49],
      [2.637, -0.566],
    ],
    0,
    0,
    0,
    256
  )
  ring(body, m.nickel, 2.998, 0.031, 0.338, 0, 0, 0.008, 0.009, 224)
  for (const z of [-0.265, 0.25]) bead(body, m.steel, 2.984, 0.017, 0, 0, z, 192)
  bead(body, m.dark, 2.897, 0.024, 0, 0, 0.424, 192)
  lathe(
    body,
    m.steel,
    [
      [2.671, 0.412],
      [2.863, 0.405],
      [2.921, 0.444],
      [2.956, 0.518],
      [2.954, 0.569],
      [2.931, 0.657],
      [2.899, 0.735],
      [2.857, 0.796],
      [2.791, 0.851],
      [2.753, 0.861],
      [2.714, 0.856],
      [2.692, 0.831],
      [2.685, 0.795],
      [2.68, 0.651],
      [2.671, 0.412],
    ],
    0,
    0,
    0,
    256
  )
  bead(body, m.nickel, 2.781, 0.012, 0, 0, 0.854, 256)
  bead(body, m.dark, 2.67, 0.018, 0, 0, 0.683, 224)
  ring(body, m.nickel, 2.686, 0.057, 0.161, 0, 0, 0.717, 0.013, 224)
  bead(body, m.steel, 2.633, 0.019, 0, 0, 0.795, 256)
  disc(body, m.nickel, 2.813, 0.18, 0, 0, -0.608, 0.061, 192)
  ring(body, m.steel, 2.76, 0.192, 0.122, 0, 0, -0.671, 0.043, 192)
  for (let i = 0; i < 8; i++) screwBack(body, m, (i * PI) / 4)
  horns(body, m)
  polish(body)
  strap(band, m)
  crown(button, m)
  const { dial, hands, update } = face(root, m)
  return {
    parts: { case: body, strap: band, crown: button, dial, hands },
    sync: (s) => {
      update(s)
      button.rotation.x = s.crown * rad
    },
  }
}
function screwBack(body, m, a) {
  const g = group(body, 2.675 * cos(a), 2.675 * sin(a), -0.735)
  disc(g, m.dark, 0.059, 0.017, 0, 0, 0)
  mesh(g, new T.BoxGeometry(0.083, 0.012, 0.01), m.steel, 0, 0, -0.009).rotation.z = a + 0.12
}
