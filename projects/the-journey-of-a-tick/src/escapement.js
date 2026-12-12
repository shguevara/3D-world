import {
  PI,
  TAU,
  sin,
  cos,
  group,
  disc,
  ring,
  bead,
  shape,
  jewel,
  screw,
  polish,
  pipe,
  rad,
} from './craft.js'
import { rim, spokes, spring, shaft } from './wheels.js'

export function escapement(parts, m) {
  const escape = parts.escape
  // Hooked fifteen-tooth wheel and the fork occupy separated planes.
  const star = group(escape, 0, 0, 0.22)
  rim(star, m.bright, 0.412, 15, 0.292, 0.037, 0, [
    [-0.5, -1.18],
    [-0.37, -1.18],
    [-0.23, -1.08],
    [0.12, 1.18],
    [0.04, 1.44],
    [0.22, 1.63],
    [0.37, 1.55],
    [0.23, 0.89],
    [-0.01, -0.88],
    [0.18, -1.18],
  ])
  spokes(star, m.gold, 0.297, 0.1, 5, 0.034, 0, 0.021)
  bead(star, m.bright, 0.3, 0.006, 0, 0, 0.02)
  bead(star, m.bronze, 0.326, 0.003, 0, 0, 0.021)
  jewel(star, m, 0, 0, 0.04, 0.062)
  polish(star)
  const lever = parts.fork
  const arms = group(lever, 0, 0, 0.282)
  for (const s of [-1, 1]) {
    const outline = [
      [-0.054, 0],
      [-0.082, 0.14],
      [-0.143, 0.237],
      [-0.278, 0.333],
      [-0.291, 0.365],
      [-0.265, 0.407],
      [-0.101, 0.3],
      [0.011, 0.145],
      [0.055, 0.065],
    ]
    shape(
      arms,
      m.nickel,
      outline.map(([x, y]) => [x, y * s]),
      0.031,
      0,
      0.008
    )
    const horn = [
      [0.32, 0],
      [0.403, 0.135],
      [0.52, 0.135],
      [0.554, 0.155],
      [0.537, 0.086],
      [0.449, 0.064],
      [0.41, 0],
    ]
    shape(
      arms,
      m.steel,
      horn.map(([x, y]) => [x, y * s]),
      0.03,
      0,
      0.006
    )
  }
  shape(
    arms,
    m.nickel,
    [
      [-0.04, -0.065],
      [0.345, -0.039],
      [0.412, -0.075],
      [0.412, 0.075],
      [0.345, 0.039],
      [-0.04, 0.065],
    ],
    0.046,
    0
  )
  shape(
    arms,
    m.blue,
    [
      [0.1, -0.016],
      [0.353, -0.011],
      [0.353, 0.011],
      [0.1, 0.016],
    ],
    0.004,
    0.027,
    0.002
  )
  disc(arms, m.steel, 0.105, 0.06, 0, 0, 0)
  jewel(arms, m, 0, 0, 0.034, 0.064)
  polish(arms)
  for (const [id, s] of [
    ['entry', 1],
    ['exit', -1],
  ]) {
    const p = (parts[id] = group(lever, -0.31, 0.346 * s, 0.293, id))
    p.rotation.z = -s * 0.57
    shape(
      p,
      m.ruby,
      [
        [-0.095, -0.034],
        [0.068, -0.034],
        [0.068, 0.034],
        [-0.079, 0.034],
      ],
      0.047,
      0,
      0.007
    )
  }
  const wheel = parts.balance,
    rimGroup = group(wheel, 0, 0, 0.342)
  ring(rimGroup, m.gold, 0.924, 0.097, 0.079, 0, 0, 0, 0.012, 160)
  bead(rimGroup, m.bright, 0.911, 0.009, 0, 0, 0.039, 128)
  ring(rimGroup, m.bronze, 0.861, 0.007, 0.004, 0, 0, 0.04, 0.001, 128)
  for (let i = 0; i < 16; i++) {
    const a = (TAU * i) / 16
    screw(rimGroup, m, 0.88 * cos(a), 0.88 * sin(a), 0.04, 0.026, a + 0.2)
  }
  spokes(rimGroup, m.gold, 0.832, 0.135, 3, 0.04, 0, 0.056)
  for (let i = 0; i < 3; i++)
    shape(
      rimGroup,
      m.bronze,
      [
        [0.22, -0.01],
        [0.75, -0.007],
        [0.75, 0.007],
        [0.22, 0.01],
      ],
      0.001,
      0.024,
      0.001
    ).rotation.z = (i * TAU) / 3
  ring(rimGroup, m.steel, 0.145, 0.047, 0.08, 0, 0, 0.024)
  polish(rimGroup)
  const roller = (parts.roller = group(wheel, 0, 0, 0.251, 'roller'))
  disc(roller, m.blue, 0.254, 0.038, 0, 0, 0)
  bead(roller, m.aqua, 0.238, 0.005, 0, 0, 0.021)
  disc(roller, m.ruby, 0.042, 0.067, -0.216, 0, 0.036, 0.006, 24)
  const hair = parts.hairspring
  const breathe = spring(hair, m.aqua, {
    r: 0.665,
    inner: 0.105,
    turns: 11,
    width: 0.014,
    height: 0.024,
    z: 0.422,
    offset: -0.7,
  })
  const stud = group(hair, 0.665 * cos(0.7), -0.665 * sin(0.7), 0.42)
  disc(stud, m.steel, 0.042, 0.047, 0, 0, 0)
  screw(stud, m, 0, 0, 0.028, 0.021)
  disc(hair, m.steel, 0.113, 0.068, 0, 0, 0.431)
  jewel(hair, m, 0, 0, 0.473, 0.077)
  // The model prescribes the swing. The roller inset shows the hidden
  // connection separately, without pretending to solve jewel contacts.
  return (s) => {
    lever.rotation.z = -s.fork * 0.107
    wheel.rotation.z = s.balance * 2.68
    breathe(wheel.rotation.z)
  }
}
