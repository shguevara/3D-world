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
  shape,
  screw,
  jewel,
  pipe,
  polish,
  canvas,
  texture,
  random,
  metal,
} from './craft.js'
import { wheel, shaft, spring, rim } from './wheels.js'
import { axes, running, winding, display } from './layout.js'
import { escapement } from './escapement.js'
import { FULL } from './movement.js'

function plate(m, g) {
  const c = canvas(1024),
    rand = random()
  c.fillStyle = '#424349'
  c.fillRect(0, 0, 1024, 1024)
  // Overlapping abrasive circles on the plate.
  for (let j = 0; j < 32; j++)
    for (let i = 0; i < 26; i++) {
      const x = i * 42 + (j % 2) * 21,
        y = j * 34
      const grad = c.createConicGradient(rand() * 0.25, x, y)
      for (const [h, col] of [
        [0, '#323942'],
        [0.19, '#81838a'],
        [0.42, '#333842'],
        [0.72, '#898583'],
        [1, '#323942'],
      ])
        grad.addColorStop(h, col)
      c.fillStyle = grad
      c.beginPath()
      c.arc(x, y, 30, 0, TAU)
      c.fill()
      for (let k = 1; k <= 30; k += 2) {
        c.strokeStyle = rand() > 0.5 ? '#14091126' : '#ffffff14'
        c.lineWidth = 1
        c.beginPath()
        c.arc(x, y, k, 0, TAU)
        c.stroke()
      }
    }
  const map = texture(c)
  disc(g, m.dark, 2.655, 0.13, 0, 0, -0.394, 0.02, 180)
  mesh(
    g,
    new T.CircleGeometry(2.61, 180),
    metal(0xecebf0, 0.43, 0.78, { map, bumpMap: map, bumpScale: 0.008 }),
    0,
    0,
    -0.325
  )
  ring(g, m.nickel, 2.67, 0.105, 0.2, 0, 0, -0.24, 0.02, 180)
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) * TAU) / 12
    if (i === 1 || i === 2) continue
    screw(g, m, 2.455 * cos(a), 2.455 * sin(a), -0.305, 0.078, a + 1.3)
  }
  for (const [id, r] of [
    ['barrel', 1.182],
    ['third', 0.994],
    ['balance', 0.954],
    ['fourth', 0.98],
    ['escape', 0.525],
  ]) {
    const [x, y] = axes[id]
    ring(g, m.dark, r + 0.038, 0.047, 0.012, x, y, -0.31, 0.003)
    ring(g, m.satin, r + 0.057, 0.014, 0.012, x, y, -0.31, 0.004)
    disc(g, m.shadow, r, 0.01, x, y, -0.314, 0.003, 96)
  }
  for (const [x, y] of [
    [-2, 0.62],
    [-1.8, 1.4],
    [-1.79, -1.33],
    [1.85, -0.61],
    [0.24, 2.08],
    [0.53, -2.14],
  ])
    jewel(g, m, x, y, -0.285, 0.094)
  polish(g)
}

function bridges(g, m) {
  const bridge = (path, holes) => {
    shape(g, m.nickel, path, 0.058, 0.321, 0.013)
    for (const [x, y, r] of holes) jewel(g, m, x, y, 0.37, r)
  }
  bridge(
    [
      [-2.37, 0.43],
      [-1.88, 0.45],
      [-1.32, 0.17],
      [-1.13, 0.58],
      [-0.83, 0.93],
      [-0.46, 1.45],
      [-0.46, 2.21],
      [-0.96, 2.11],
      [-1.03, 1.32],
      [-1.43, 0.86],
      [-1.98, 0.75],
    ],
    [
      [-0.73, 0.92, 0.098],
      [-1.48, 0.428, 0.087],
    ]
  )
  bridge(
    [
      [-2.46, 0.21],
      [-2.25, 0.28],
      [-1.53, 0.137],
      [-1.396, 0.045],
      [-1.426, -0.123],
      [-1.69, -0.22],
      [-1.84, -0.45],
      [-1.61, -0.89],
      [-1.3, -0.87],
      [-1.19, -1],
      [-1.32, -1.138],
      [-1.71, -1.08],
      [-2.27, -0.56],
    ],
    [
      [-1.55, 0, 0.096],
      [-1.32, -1, 0.081],
    ]
  )
  for (const [x, y] of [
    [-2.235, 0.575],
    [-0.743, 1.915],
    [-2.2, 0.065],
    [-1.962, -0.61],
  ])
    screw(g, m, x, y, 0.37, 0.102, 1.36)
  shape(
    g,
    m.nickel,
    [
      [0.36, -1.03],
      [0.43, -0.86],
      [0.59, -0.86],
      [0.98, -1.4],
      [1.59, -1.61],
      [1.33, -1.98],
      [0.834, -1.746],
    ],
    0.043,
    0.499,
    0.014
  )
  jewel(g, m, 0.5, -1, 0.537, 0.093)
  screw(g, m, 1.235, -1.742, 0.541, 0.123)
  shape(
    g,
    m.satin,
    [
      [0.7, 2.18],
      [0.85, 1.03],
      [0.89, 0.718],
      [1.145, 0.708],
      [1.3, 1.502],
      [1.55, 1.76],
      [1.208, 2.028],
    ],
    0.068,
    0.33,
    0.014
  )
  screw(g, m, 1.028, 1.86, 0.39, 0.107)
  jewel(g, m, ...axes.barrel, 0.382, 0.104)
  polish(g)
}
export function machine(root, m) {
  const parts = {}
  const base = (parts.plate = group(root, 0, 0, 0, 'plate'))
  plate(m, base)
  bridges((parts.bridges = group(root, 0, 0, 0, 'bridges')), m)
  for (const id of [...Object.keys(axes), 'hairspring'])
    parts[id] = shaft(root, id === 'hairspring' ? 'balance' : id)
  parts.hairspring.name = 'hairspring'
  for (const { driver, driven, wheel: w, pinion: p, z } of running) {
    if (driver !== 'barrel') wheel(parts[driver], m, w, z)
    wheel(parts[driven], m, p, z, m.nickel, true)
    disc(parts[driven], m.steel, 0.058, 0.156, 0, 0, z + 0.038, 0.008, 32)
    if (driven !== 'escape') jewel(parts[driven], m, 0, 0, z + 0.115, 0.056)
  }
  for (const { driver, driven, wheel: w, pinion: p, z } of display) {
    wheel(parts[driver], m, w, z, m.steel, true)
    wheel(parts[driven], m, p, z, m.gold)
  }
  disc(parts.intermediate, m.steel, 0.06, 0.14, 0, 0, 0.48)
  screw(parts.intermediate, m, 0, 0, 0.551, 0.043)
  disc(parts.cannon, m.steel, 0.07, 0.51, 0, 0, 0.339)
  ring(parts.hourWheel, m.gold, 0.104, 0.031, 0.081, 0, 0, 0.537)
  for (const key of ['centre', 'third', 'fourth', 'escape', 'cannon', 'hourWheel', 'intermediate'])
    polish(parts[key])
  const regulate = escapement(parts, m)
  const barrel = parts.barrel
  const { wheel: b, z } = running[0]
  disc(barrel, m.bronze, b.r - 0.06, 0.055, 0, 0, -0.255)
  disc(barrel, m.dark, b.r - 0.08, 0.013, 0, 0, -0.218)
  rim(barrel, m.gold, b.r, b.n, b.r - 0.117, 0.05, z).rotation.z = b.phase
  ring(barrel, m.brass, b.r - 0.07, 0.047, 0.134, 0, 0, -0.149)
  bead(barrel, m.bright, b.r - 0.103, 0.011, 0, 0, z + 0.024, 128)
  bead(barrel, m.bronze, b.r - 0.066, 0.006, 0, 0, z + 0.024, 128)
  polish(barrel)
  const coil = (parts.spring = group(barrel, 0, 0, 0, 'spring'))
  const tighten = spring(coil, m.bright, {
    r: b.r - 0.13,
    inner: 0.144,
    turns: 13,
    width: 0.024,
    height: 0.115,
    z: -0.144,
  })
  const arbor = (parts.arbor = group(root, ...axes.barrel, 0, 'arbor'))
  disc(arbor, m.steel, 0.134, 0.467, 0, 0, 0.001)
  jewel(arbor, m, 0, 0, 0.255, 0.11)
  const ratchet = parts.ratchet
  wheel(ratchet, m, winding.wheel, winding.z, m.nickel)
  for (let j = 1; j <= 4; j++)
    bead(ratchet, m.steel, winding.wheel.r * (0.839 + j * 0.02), 0.0025, 0, 0, 0.233)
  polish(ratchet)
  wheel(parts.crownWheel, m, winding.pinion, winding.z, m.gold)
  screw(parts.crownWheel, m, 0, 0, 0.251, 0.084)
  polish(parts.crownWheel)
  const click = (parts.click = group(root, 1.66, 1.53, 0.21, 'click'))
  shape(
    click,
    m.steel,
    [
      [-0.25, -0.113],
      [-0.22, -0.201],
      [-0.148, -0.093],
      [0.049, -0.081],
      [0.08, 0.056],
      [-0.089, 0.08],
    ],
    0.054,
    0,
    0.012
  )
  screw(click, m, 0, 0, 0.059, 0.066)
  const wire = (parts.clickSpring = group(root, 0, 0, 0, 'clickSpring'))
  pipe(
    wire,
    m.bright,
    [
      [0.64, 2.157, 0.225],
      [0.842, 2.132, 0.225],
      [1.31, 1.875, 0.225],
      [1.462, 1.53, 0.225],
    ],
    0.021
  )
  screw(wire, m, 0.635, 2.157, 0.235, 0.071)
  const stem = (parts.stem = group(root, 0, 0, 0, 'stem'))
  disc(stem, m.steel, 0.062, 1.47, 2.51, 0, 0).rotation.y = PI / 2
  for (const [x, id] of [
    [2.14, 'winding'],
    [1.909, 'sliding'],
  ]) {
    const p = (parts[id] = group(stem, x, 0, 0, id))
    p.rotation.y = PI / 2
    rim(p, m.steel, 0.141, 14, 0.074, 0.154, 0)
    disc(p, m.nickel, 0.083, 0.17, 0, 0, 0)
  }
  function sync(s) {
    for (const k of ['barrel', 'centre', 'third', 'fourth', 'escape', 'cannon', 'hourWheel', 'intermediate'])
      parts[k].rotation.z = -s.a[k] * rad
    const twist = s.crown * rad
    parts.stem.rotation.x = twist
    ratchet.rotation.z = arbor.rotation.z = -twist * 0.375
    parts.crownWheel.rotation.z = (twist * 0.375 * 48) / 28
    click.rotation.z = -0.075 * Math.sin(twist * 4.5) ** 2
    tighten(arbor.rotation.z - barrel.rotation.z, (s.reserve / FULL - 0.5) * 0.99)
    regulate(s)
  }
  return { parts, sync }
}
