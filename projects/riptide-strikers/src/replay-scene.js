import { venues, gates, RAIL } from './venues.js'
// Perspective stadium for highlights. Angles and positions are in world units.
// The same articulated sprites are billboarded into a depth-sorted 3D scene.
import { atTime } from './highlights.js'
import { runner, football } from './actors.js'
import { ink, white, yellow, aqua, tau, box, poly, line, oval, spark, ramp, text } from './draw.js'
import { BAR, HALF, GOAL, KITS, TYPES, clamp, random } from './roster.js'

const NEAR = 96,
  LENS = 1080,
  CY = 471
export function camera(clip, scene, orbit) {
  const dir = clip.goal.team ? -1 : 1
  const yaw = orbit.yaw,
    pitch = orbit.pitch
  const cs = Math.cos(yaw),
    sn = Math.sin(yaw),
    up = Math.sin(pitch),
    front = Math.cos(pitch)
  const ball = scene.ball
  const x = ball.x * 0.88 + dir * HALF * 0.12,
    y = ball.y * 0.82,
    z = 35 + ball.z * 0.35
  const distance = orbit.distance
  function eye(v) {
    const u = v[0] - x,
      w = v[1] - y,
      h = (v[2] || 0) - z
    const forward = u * sn - w * cs
    return [u * cs + w * sn, forward * up + h * front, distance + forward * front - h * up]
  }
  function project([a, b, d]) {
    const scale = LENS / d
    return [800 + a * scale, CY - b * scale, scale, d]
  }
  function point(...xyz) {
    return project(eye(xyz))
  }
  // Clip before the perspective divide. In a low view the near touchline
  // and the other half of the stand can sit behind the camera.
  function shape(v, closed) {
    const out = []
    let a = closed ? eye(v.at(-1)) : null
    for (const q of v) {
      const b = eye(q)
      if (a && a[2] < NEAR !== b[2] < NEAR) {
        const t = (NEAR - a[2]) / (b[2] - a[2])
        const cut = project([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), NEAR])
        out.push(cut[0], cut[1])
      }
      if (b[2] >= NEAR) {
        const p = project(b)
        out.push(p[0], p[1])
      }
      a = b
    }
    return out
  }
  return {
    point,
    shape,
    cs,
    sn,
    up,
    front,
    yaw,
    pos: [x - distance * front * sn, y + distance * front * cs, z + distance * up],
    horizon: CY - (LENS * up) / front
  }
}

function painter(c, cam) {
  function surface(color, ...v) {
    const a = cam.shape(v, true)
    if (a.length >= 6) poly(c, color, ...a)
  }
  function bar(color, width, a, b) {
    const out = cam.shape([a, b], false)
    if (out.length === 4) {
      const p = cam.point(...a),
        q = cam.point(...b)
      line(
        c,
        color,
        width * clamp(((p[3] > NEAR ? p[2] : 3) + (q[3] > NEAR ? q[2] : 3)) * 0.5, 0.3, 3),
        ...out
      )
    }
  }
  function strip(color, w, v) {
    for (let j = 1; j < v.length; j++) bar(color, w, v[j - 1], v[j])
  }
  return { c, cam, surface, bar, strip }
}
function surroundings(P, art, venue) {
  const { c, cam, surface, bar } = P
  const h = clamp(cam.horizon, -90, 305)
  const shift = Math.sin(cam.yaw) * 265
  c.fillStyle = '#03418c'
  c.fillRect(0, 0, 1600, 900)
  c.drawImage(art.sky(venue), 0, 0, 2172, 418, -288 + shift, h - 319, 2176, 319)
  c.drawImage(art.sky(venue), 0, 418, 2172, 306, 0, h, 1600, 900 - h)
  const rnd = random(314)
  for (const side of [-1, 1]) {
    for (const [axis, length, span] of [
      [0, 730, 413],
      [1, 415, 720]
    ]) {
      const v = (u, z) => (axis === 0 ? [side * length, u, z] : [u, side * length, z])
      if (cam.pos[axis] * side >= length || (axis === 0 ? cam.sn : -cam.cs) * side < -0.21) continue
      const count = axis === 0 ? 7 : 12
      for (let j = 0; j < count; j++) {
        const a = -span + (2 * span * j) / count,
          b = a + (2 * span) / count
        const m = (a + b) * 0.5
        if (!axis && Math.abs(m) < 146) continue
        surface('#103b73', v(a, 0), v(b, 0), v(b, 59), v(a, 59))
        for (let k = 0; k < 34; k++) {
          const u = a + (b - a) * rnd()
          const z = 24 + rnd() * 35
          const p = cam.point(...v(u, z))
          const col = ['#ffd515', white, '#fe472d', '#21c9ff', '#3056cb'][k % 5]
          if (p[3] < NEAR || p[0] < -20 || p[0] > 1620) continue
          oval(c, col, p[0], p[1], 4 * p[2], 7 * p[2])
          oval(c, k % 2 ? '#ffc487' : '#111d3c', p[0], p[1] - 6 * p[2], 3.4 * p[2])
        }
        surface([ink, '#ff442c', '#184cc1', '#ffcc00'][j % 4], v(a, 0), v(b, 0), v(b, 25), v(a, 25))
        bar(white, 2, v(a, 25), v(b, 25))
        const p = cam.point(...v(m, 13))
        if (p[3] > NEAR) {
          const left = cam.point(...v(a, 13)),
            right = cam.point(...v(b, 13))
          const tilt = Math.atan2(right[1] - left[1], right[0] - left[0])
          c.save()
          c.translate(p[0], p[1])
          c.rotate(Math.atan(Math.tan(tilt)))
          c.scale(Math.max(0.22, Math.min(1, Math.abs((right[0] - left[0]) / (120 * p[2])))), 1)
          text(
            c,
            ['RIPTIDE', 'SUNS  ///', 'ORCAS  ///', 'WAVE CLUB'][j % 4],
            0,
            0,
            16 * p[2],
            j % 4 === 3 ? ink : white
          )
          c.restore()
        }
        if (j % 2 === 0) {
          bar(ink, 2, v(a, 45), v(a, 93))
          surface(j % 4 ? '#ff4023' : '#1353ff', v(a, 92), v(a + 36, 92), v(a + 36, 73), v(a, 73))
          bar(white, 4, v(a, 82), v(a + 36, 82))
        }
      }
    }
  }
}

const grains = (() => {
  const r = random(956)
  return Array.from({ length: 600 }, () => [r() * 1360 - 680, r() * 790 - 395, r() * 15 + 2, r()])
})()
function field(P, t, venue) {
  const { c, cam, surface, bar, strip } = P
  const rect = (x, y, u, v) => [
    [x, y],
    [u, y],
    [u, v],
    [x, v]
  ]
  surface('#04374f', ...rect(-700, -410, 700, 410))
  surface(ramp(c, 0, 150, 0, 860, ...venues[venue].pitch), ...rect(-692, -406, 692, 406))
  for (let k = -7; k < 7; k += 2) surface('#005c7629', ...rect(k * 93, -405, (k + 1) * 93, 405))
  for (let i = -8; i <= 8; i++) bar('#fff1', 1, [-690, i * 47], [690, i * 47])
  for (let i = -14; i <= 14; i++) bar('#fff1', 1, [i * 47, -405], [i * 47, 405])
  for (const [x, y, w, a] of grains) {
    const p = cam.point(x, y)
    if (p[3] < NEAR || p[1] > 900 || p[0] < 0 || p[0] > 1600) continue
    oval(c, '#d9fff642', p[0], p[1], w * p[2], 1.1 * p[2])
    if (Math.sin(t * 4 + a * 160) > 0.955) spark(c, p[0], p[1], 3 * p[2], '#ffffffcd')
  }
  const paint = '#e6fff4'
  const bounds = rect(-650, -380, 650, 380)
  strip(paint, 4, [...bounds, bounds[0]])
  bar(paint, 4, [0, -380], [0, 380])
  function arc(x, r, angle, start) {
    const v = []
    for (let i = 0; i <= 50; i++) {
      const a = start + (i * angle) / 50
      v.push([x + Math.cos(a) * r, Math.sin(a) * r])
    }
    strip(paint, 3.5, v)
  }
  arc(0, 127, tau, 0)
  if (venue === 1)
    for (let d of [-1, 1]) {
      bar('#ff741a', 15, [-RAIL, d * 380, 2], [RAIL, d * 380, 2])
      bar('#fffbae', 6, [-RAIL, d * 380, 4], [RAIL, d * 380, 4])
    }
  if (venue === 2)
    for (let j = 0; j < 2; j++) {
      const { x, y } = gates[j]
      for (let k = 0; k < 4; k++) {
        const v = []
        for (let i = 0; i <= 28; i++) {
          const a = (k * tau) / 4 + i * 0.102 - t * 2.5,
            r = 64 - 2 * i
          v.push([x + Math.cos(a) * r, y + Math.sin(a) * r, 1])
        }
        strip(j ? '#ff72fb' : '#42ffed', 6, v)
      }
    }
  for (const d of [1, -1]) {
    for (const [x, y] of [
      [447, 220],
      [566, 138]
    ]) {
      strip(paint, 4, [
        [650 * d, -y],
        [x * d, -y],
        [x * d, y],
        [650 * d, y]
      ])
    }
    arc(499 * d, 103, 2.08, (d === 1 ? Math.PI : 0) - 1.04)
    bar(paint, 9, [504 * d, -2], [504 * d, 2])
    for (let k = -7; k < 7; k++) {
      const f = 650 / 7
      surface(k % 2 ? ink : '#f9feff', ...rect(k * f, d * 390, (k + 1) * f, d * 403))
    }
  }
}
function waterLines(P, scene) {
  const { bar, strip, surface } = P
  const t = scene.tide
  if (t.active && Math.abs(t.x) < 684) {
    const d = t.dir
    const front = []
    for (let j = -380; j <= 380; j += 19) {
      const x = t.x + 9 * Math.sin(j * 0.05 + scene.time * 5)
      front.push([x, j, 4])
      if (j === 380) break
      for (let i = 0; i < 4; i++) {
        const a = x - i * 25 * d,
          b = x - (i + 1) * 25 * d
        surface(
          ['#76faffbb', '#029afaa8', '#047cfc76', '#20cbef37'][i],
          [a, j],
          [a, j + 19],
          [b, j + 19],
          [b, j]
        )
      }
      bar('#d1ffffbe', 5, [x - d * 15, j, 2], [x - d * 8, j + 10, 5])
    }
    strip(white, 5, front)
  }
  for (const w of scene.wakes) {
    const v = w.pts.slice(0, w.n).map((p) => [p.x, p.y, 1])
    strip('#bfffffb3', 33, v)
    strip(w.hot ? yellow : KITS[w.team].wake, 23, v)
    for (let i = 1; i < v.length; i += 6) bar(white, 6, v[i - 1], v[i])
  }
}
function net(P, d, scene) {
  const { bar, strip, surface } = P
  const depth = 77
  const p = (u, y, z) => [d * (650 + u), y, z]
  const bulge = Math.max(0, scene.ball.x * d - HALF)
  const stretch = (y, z) =>
    bulge * 0.44 * Math.exp(-Math.abs(scene.ball.y - y) / 83 - Math.abs(scene.ball.z - z) / 57)
  const back = (y, z) => p(depth - z * 0.18 + stretch(y, z), y, z)
  surface('#e1feff25', p(0, -GOAL, BAR), p(0, GOAL, BAR), back(GOAL, BAR), back(-GOAL, BAR))
  for (const y of [-GOAL, GOAL]) {
    strip('#ecffff', 4, [p(0, y, 0), back(y, 0), back(y, BAR), p(0, y, BAR)])
    for (let i = 1; i < 6; i++)
      bar('#ffffffb5', 1.25, p((i * depth) / 6, y, 0), p((i * (depth - BAR * 0.18)) / 6, y, BAR))
  }
  for (let j = 0; j <= 18; j++) {
    const y = (j / 9 - 1) * GOAL
    const pts = [p(0, y, BAR)]
    for (let i = 8; i >= 0; i--) pts.push(back(y, (i * BAR) / 8))
    strip('#e6ffffbf', 1.5, pts)
  }
  for (let i = 0; i <= 8; i++) {
    const z = (BAR * i) / 8,
      v = [p(0, -GOAL, z)]
    for (let j = 0; j <= 18; j++) v.push(back((j / 9 - 1) * GOAL, z))
    v.push(p(0, GOAL, z))
    strip('#efffffce', 1.6, v)
    bar('#f4ffffb5', 1.2, p(i * 8, -GOAL, BAR), p(i * 8, GOAL, BAR))
  }
  const frame = [p(0, -GOAL, 0), p(0, -GOAL, BAR), p(0, GOAL, BAR), p(0, GOAL, 0)]
  strip('#052854', 12, frame)
  strip(white, 8, frame)
  for (const y of [-GOAL, GOAL]) bar(d > 0 ? '#2867ff' : '#ff3c26', 8, p(0, y, 0), p(0, y, 19))
}
export function drawReplay(c, art, clip, t, orbit) {
  const scene = atTime(clip, t),
    cam = camera(clip, scene, orbit),
    P = painter(c, cam)
  c.save()
  c.lineCap = 'round'
  c.lineJoin = 'round'
  surroundings(P, art, clip.venue)
  field(P, scene.time, clip.venue)
  waterLines(P, scene)
  const sorted = scene.players
    .map((p) => ({ p, pt: cam.point(p.x, p.y) }))
    .filter(({ pt }) => pt[3] > NEAR && pt[0] > -160 && pt[0] < 1760 && pt[1] < 1260)
    .sort((a, b) => b.pt[3] - a.pt[3])
  const b = scene.ball
  for (const {
    pt: [x, y, k]
  } of sorted)
    oval(c, '#00345465', x, y, 31 * k, 11 * k)
  const shade = cam.point(b.x, b.y)
  oval(c, '#002b526a', shade[0], shade[1], shade[2] * 17, shade[2] * 7)
  for (const d of [1, -1]) net(P, d, scene)
  for (const { p, pt } of sorted) {
    const dx = p.fx * cam.cs + p.fy * cam.sn
    const face = Math.abs(dx) > 0.1 ? Math.sign(dx) : pt[0] < 800 ? 1 : -1
    const pose = scene.after ? (p.team === clip.goal.team ? scene.after * 1.35 : -1) : 0
    runner(c, { ...p, face }, art.heads, scene.time, pose, pt)
  }
  const point = (q) => [q.x, q.y, q.z + 15]
  const special = TYPES[b.id % 4]?.skill === b.kind
  const tint =
    b.kind === 'Fire bank'
      ? '#ff9a18'
      : b.kind === 'Skyway'
        ? aqua
        : b.kind === 'wake'
          ? b.perfect
            ? yellow
            : aqua
          : special
            ? TYPES[b.id % 4].color
            : white
  if (!b.held && scene.after < 0.25) {
    const n = special ? 18 : 10
    for (let i = Math.max(1, scene.index - n + 1); i <= scene.index; i++) {
      const a = clip.frames[i - 1].ball,
        q = clip.frames[i].ball
      if (a.held || a.kind !== b.kind) continue
      const k = (1 + (i - scene.index) / n) * (1 - scene.after * 4)
      c.globalAlpha = k * 0.7
      P.bar(tint, 38 * k, point(a), point(q))
      P.bar(white, 14 * k, point(a), point(q))
    }
    c.globalAlpha = 1
  }
  const screen = cam.point(...point(b))
  if (scene.after > 0) {
    for (let i = 0; i < 63; i++) {
      const s = scene.after,
        v = 90 + 64 * Math.sin(i * 8)
      const [x, y, k] = cam.point(
        b.x + s * Math.sin(i * 9) * v,
        b.y + s * Math.cos(i * 9) * v,
        24 + v * s * 1.9 - 233 * s * s
      )
      box(c, [yellow, aqua, white, '#ff5139'][i % 4], x, y, 6 * k, 3 * k, 2 * Math.sin(i + s * 13))
    }
  }
  football(c, b, scene.time, screen)
  const film = ramp(c, 0, 0, 0, 156, '#03193896', '#03193800')
  box(c, film, 0, 0, 1600, 156)
  box(c, ramp(c, 0, 700, 0, 900, '#02133300', '#031329d9'), 0, 700, 1600, 200)
  c.restore()
}
