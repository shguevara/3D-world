import { venues } from './venues.js'
import { light } from './panorama.js'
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
  buffer,
  tau,
  path
} from './draw.js'
import { HALF, SIDE, GOAL, BAR, random, clamp } from './roster.js'

function stand(c, rnd, venue) {
  poly(c, '#002953', 159, 124, 1441, 124, 1519, 191, 81, 191)
  for (let j = 0; j < 5; j++) {
    const y = 121 + j * 9
    const x0 = 174 - j * 9
    box(c, '#123e72', x0, y + 7, 1600 - x0 * 2, 5)
    for (let x = x0; x < 1600 - x0; x += 6 + rnd() * 5) {
      if (Math.abs(x - 800) < 50 || Math.abs(x - 800) % 242 < 9) continue
      const py = y + rnd() * 4
      const shirt = [
        x < 800 ? '#ff4730' : '#236cff',
        '#fafef3',
        '#ffbd28',
        '#038ddd',
        '#fff5da',
        '#223679',
        x < 800 ? '#ee3830' : '#54edff'
      ][Math.floor(rnd() * 7)]
      box(c, shirt, x, py, 6, 8)
      oval(c, rnd() < 0.35 ? '#483455' : '#f7cd92', x + 3, py - 1, 2.9, 3)
      box(c, rnd() < 0.3 ? shirt : '#1a2f54', x, py - 4, 6, 2)
      if (rnd() < 0.55) line(c, '#ffda9e', 2, x, py + 4, x - 3, py - 3)
    }
  }
  for (const sign of [1, -1]) {
    c.save()
    c.translate(800, 0)
    c.scale(sign, 1)
    for (let j = 0; j < 2; j++) {
      const x = j ? 455 : 625,
        y = j ? 85 : 45
      line(c, '#05295a', 7, x, 182, x, y)
      line(c, '#e3ebef', 3, x + 3, 182, x + 3, y)
      c.save()
      c.translate(x, y)
      c.rotate(0.091)
      box(c, ink, -32, -12, 63, 32)
      box(c, '#6085a4', -31, -13, 64, 28)
      for (let i = 0; i < 6; i++)
        for (let k = 0; k < 3; k++) {
          box(c, '#d0e1ee', -30 + 10.6 * i, -12 + k * 9, 9, 8)
          oval(c, '#fffef5', -26 + 10.6 * i, -8 + k * 9, 3.6)
        }
      c.restore()
    }
    c.restore()
  }
  poly(c, '#d5edfa', 118, 157, 1482, 157, 1534, 199, 66, 199)
  box(c, ink, 114, 158, 1372, 36)
  for (let j = 0; j < 9; j++) {
    const x = 117 + j * 152
    const col = [
      ['#07318c', '#f23f28', '#06456d', '#ffca13'],
      ['#482065', '#ef354c', '#bc3169', '#ffd63d'],
      ['#451c88', '#c01677', '#152057', '#55fcff']
    ][venue][j % 4]
    box(c, col, x, 161, 150, 29, 4)
    const t = [
      'WAVE  CLUB',
      'SUNS   ///',
      'RIPTIDE',
      '»  SURF  «',
      venues[venue].name.toUpperCase(),
      '//  STRIKERS',
      'TIDAL   FC',
      'ORCAS   ///',
      'WAVE  CLUB'
    ][j]
    text(c, t, x + 75, 175, 20, j % 4 === 3 ? ink : white)
    line(c, '#ffffff41', 2, x + 5, 163, x + 151, 163)
  }
  box(c, '#2d6793', 99, 191, 1402, 7)
  box(c, white, 96, 192, 1408, 2)
}

function outline(x, y) {
  return [...proj(-x, -y), ...proj(x, -y), ...proj(x, y), ...proj(-x, y)]
}
function turf(c, rnd, venue) {
  const verts = outline(683, 410)
  poly(c, ink, ...proj(-702, -410), ...proj(702, -410), ...proj(702, 456), ...proj(-702, 456))
  poly(c, '#128db2', ...proj(-692, -410), ...proj(692, -410), ...proj(692, 438), ...proj(-692, 438))
  poly(c, '#d1ffff', ...outline(688, 418))
  poly(c, ramp(c, 0, 192, 0, 810, ...venues[venue].pitch), ...verts)
  c.save()
  path(c, verts, true)
  c.clip()
  for (let i = -7; i < 7; i++) {
    const x = i * 93
    poly(
      c,
      venue ? (i % 2 ? '#150a652b' : '#79ffff19') : i % 2 ? '#00988d55' : '#85fcb327',
      ...proj(x, -412),
      ...proj(x + 93, -412),
      ...proj(x + 93, 412),
      ...proj(x, 412)
    )
  }
  // Water over tiled turf. The little caustic threads are static, the glints move.
  for (let j = -10; j < 10; j++) {
    line(c, '#15667c25', 1.2, 0, sy(j * 42), 1600, sy(j * 42))
    const y = j * 42
    for (let i = -16; i < 16; i++) {
      const x = i * 46.5
      line(c, '#c4ffec1a', 1, ...proj(x, y), ...proj(x, y + 42))
    }
  }
  for (let i = 0; i < 16000; i++) {
    const x = rnd() * 1600,
      y = 190 + rnd() * 619
    box(c, rnd() < 0.65 ? '#fff5b519' : '#01466419', x, y, rnd() * 9 + 1, rnd() * 2 + 0.3)
  }
  for (let i = 0; i < 530; i++) {
    const x = rnd() * 1600,
      y = 190 + rnd() * 619
    const k = (Math.abs(x - 800) / 800) ** 2 + ((y - 500) / 370) ** 2
    c.globalAlpha = 0.023 + k * 0.09
    poly(
      c,
      white,
      x,
      y,
      x + 19,
      y - 1,
      x + 31,
      y - 4,
      x + 58,
      y - 4,
      x + 30,
      y - 2,
      x + 14,
      y + 2,
      x - 16,
      y + 1
    )
    oval(c, white, x - 22, y + 4, 6, 0.9)
  }
  c.globalAlpha = 1
  for (const sign of [-1, 1]) {
    poly(
      c,
      '#07307032',
      ...proj(sign * 607, -410),
      ...proj(sign * 689, -410),
      ...proj(sign * 689, 410),
      ...proj(sign * 660, 410)
    )
    poly(
      c,
      '#07377625',
      ...proj(0, -411),
      ...proj(sign * 689, -411),
      ...proj(sign * 689, -332),
      ...proj(sign * 450, -359)
    )
  }
  if (venue) {
    const night = venue === 2
    for (let j = 0; j < 12; j++) {
      const x = 125 + j * 123
      const col = (night ? ['#15eeff', '#127dfe', '#ff268f'] : ['#ff9660', '#ff4b71', '#ffe28a'])[
        j % 3
      ]
      light(c, x, 201, 223, col + '56')
      light(c, x, 822, 198, col + '45')
      for (let i = 0; i < 159; i++) {
        const u = rnd()
        c.globalAlpha = (1 - u) * 0.36
        box(
          c,
          col,
          x + (rnd() - 0.5) * (45 + 110 * u),
          198 + u * 187,
          2 + rnd() * (6 + 31 * u),
          1 + rnd() * 2,
          3
        )
      }
    }
    c.globalAlpha = 1
    const rim = night ? '#3cf9ff' : '#ffa14b'
    for (let w = 20; w > 1; w -= 5)
      line(c, rim + '35', w, ...outline(650, 380), ...proj(-650, -380))
  }
  const paint = venue ? '#dcfdffdf' : '#ddffeddb'
  c.lineCap = 'round'
  c.lineJoin = 'round'
  line(c, paint, 4, ...outline(650, 380), ...proj(-650, -380))
  line(c, paint, 4, ...proj(0, -380), ...proj(0, 380))
  c.beginPath()
  c.ellipse(800, 498, 127, 94, 0, 0, tau)
  c.strokeStyle = paint
  c.stroke()
  oval(c, paint, 800, 498, 7, 5)
  for (const sign of [-1, 1]) {
    for (const [x, y] of [
      [447, 220],
      [566, 138]
    ]) {
      line(
        c,
        paint,
        4,
        ...proj(sign * 650, -y),
        ...proj(sign * x, -y),
        ...proj(sign * x, y),
        ...proj(sign * 650, y)
      )
    }
    const arc = []
    for (let i = -12; i <= 12; i++) {
      const t = (i / 12) * 1.04
      arc.push(...proj((499 - 103 * Math.cos(t)) * sign, 100 * Math.sin(t)))
    }
    line(c, paint, 4, ...arc)
    oval(c, paint, sx(sign * 504, 0), 498, 5, 4)
    for (const yy of [-1, 1]) {
      const arc = []
      for (let j = 0; j <= 12; j++) {
        const t = (j * Math.PI) / 24
        arc.push(...proj((650 - 34 * Math.cos(t)) * sign, (380 - 34 * Math.sin(t)) * yy))
      }
      line(c, paint, 4, ...arc)
    }
    // Corner pads, tide lights and rail bumpers
    for (let j = 0; j < 14; j++) {
      const y = -406 + j * 58
      const signcol = sign === 1 ? '#2e73f4' : '#ff4127'
      poly(
        c,
        '#083453',
        ...proj(667 * sign, y),
        ...proj(695 * sign, y),
        ...proj(695 * sign, y + 56),
        ...proj(667 * sign, y + 56)
      )
      poly(
        c,
        signcol,
        ...proj(670 * sign, y),
        ...proj(690 * sign, y),
        ...proj(690 * sign, y + 53),
        ...proj(670 * sign, y + 53)
      )
      line(c, '#ffffffa1', 3, ...proj(671 * sign, y + 3), ...proj(671 * sign, y + 49))
      if (j % 3 === 1)
        line(
          c,
          white,
          6,
          ...proj(674 * sign, y + 21),
          ...proj(686 * sign, y + 27),
          ...proj(674 * sign, y + 32)
        )
    }
  }
  c.restore()
  // Near edge grandstand
  box(c, '#f4fbff', 43, 801, 1514, 5)
  box(c, ink, 35, 806, 1530, 33)
  for (let j = 0; j < 31; j++) {
    const x = 39 + 49 * j
    box(c, j % 2 ? '#164987' : '#235eae', x, 808, 48, 20, -3)
    box(c, '#67b9f5', x + 2, 809, 43, 3, -1)
    if (j % 4 === 2) box(c, aqua, x + 5, 815, 36, 4, -1)
  }
  for (let j = 0; j < 2; j++) {
    for (let x = 0; x < 1600; x += 13) {
      const y = 837 + j * 19 + rnd() * 11
      const color = [ink, '#f4c995', '#632e33', '#122953', '#e5d593'][Math.floor(rnd() * 5)]
      oval(c, color, x, y, 10, 12)
      oval(c, rnd() > 0.4 ? (x < 800 ? '#bc391c' : '#1420a9') : '#015278', x, y + 19, 15, 15)
    }
  }
  box(c, ramp(c, 0, 816, 0, 889, '#04173700', '#041737b8', '#041737'), 0, 816, 1600, 95)
}
function paintGoal(c, d) {
  const x = d * HALF,
    depth = d * 80
  const p = (u, v, h) => proj(x + u, v, h)
  poly(
    c,
    '#00335555',
    ...p(0, -GOAL, 0),
    ...p(depth * 1.4, -GOAL + 20, 0),
    ...p(depth * 1.4, GOAL + 28, 0),
    ...p(0, GOAL, 0)
  )
  poly(
    c,
    '#002756b3',
    ...p(depth, -GOAL, 0),
    ...p(depth, GOAL, 0),
    ...p(depth * 0.8, GOAL, 75),
    ...p(depth * 0.8, -GOAL, 75)
  )
  poly(
    c,
    '#d6ffff87',
    ...p(0, -GOAL, 83),
    ...p(0, GOAL, 83),
    ...p(depth * 0.8, GOAL, 75),
    ...p(depth * 0.8, -GOAL, 75)
  )
  for (let k = 0; k <= 8; k++) {
    const t = k / 8
    line(
      c,
      '#c7eaffab',
      1.4,
      ...p(depth * (1 - 0.2 * t), -GOAL, 75 * t),
      ...p(depth * (1 - 0.2 * t), GOAL, 75 * t)
    )
    line(
      c,
      '#ffffffd4',
      1.4,
      ...p(depth * 0.8 * t, -GOAL, 83 - 8 * t),
      ...p(depth * 0.8 * t, GOAL, 83 - 8 * t)
    )
  }
  for (let v = -120; v <= 120; v += 16) {
    line(c, '#ebfdffbb', 1.4, ...p(depth, v, 0), ...p(depth * 0.8, v, 75), ...p(0, v, 83))
  }
  for (const v of [-GOAL, GOAL]) {
    poly(c, '#caffff5b', ...p(0, v, 0), ...p(depth, v, 0), ...p(depth * 0.8, v, 75), ...p(0, v, 83))
    for (let k = 0; k <= 7; k++) {
      const t = k / 7
      line(c, '#dfffffcf', 1.4, ...p(0, v, t * 83), ...p(depth * (1 - t * 0.2), v, t * 75))
      line(c, '#dfffffcf', 1.4, ...p(depth * t, v, 0), ...p(depth * t * 0.8, v, 83 - t * 8))
    }
    line(c, '#8dbacb', 5, ...p(depth, v, 0), ...p(depth * 0.8, v, 75), ...p(0, v, 83))
  }
  const frame = [...p(0, -GOAL, 0), ...p(0, -GOAL, 83), ...p(0, GOAL, 83), ...p(0, GOAL, 0)]
  line(c, '#04224c', 13, ...frame)
  line(c, white, 8, ...frame)
  for (const v of [-GOAL, GOAL])
    line(c, d > 0 ? '#327aff' : '#ef3924', 9, ...p(0, v, 2), ...p(0, v, 23))
}

export function stadium(bay, venue = 0) {
  const c = buffer(1600, 900)
  c.drawImage(bay, 0, 157, 2172, 258, 0, 0, 1600, 129)
  c.drawImage(bay, 0, 415, 2172, 309, 0, 129, 1600, 771)
  const rnd = random(31)
  for (const d of [-1, 1])
    for (let j = 0; j < 410; j++) {
      const y = rnd() * 685 + 173,
        x = 800 + d * (644 + rnd() * 88 + (y - 498) * 0.145)
      oval(
        c,
        venue ? (venue === 2 ? '#5ffbff79' : '#ffc96580') : rnd() < 0.5 ? '#9ff8ff80' : '#ffffff83',
        x,
        y,
        rnd() * 14,
        rnd() * 3
      )
    }
  stand(c, rnd, venue)
  if (venue) {
    box(c, venue === 2 ? '#2306535c' : '#65104921', 0, 96, 1600, 102)
    for (let j = 0; j < 193; j++) {
      const x = 148 + rnd() * 1306
      const y = 123 + rnd() * 32
      const col = ['#b8faff', '#ffa678', '#fffbbd', '#f573ff'][j % 4]
      light(c, x, y, 9, col + '88')
      oval(c, col, x, y, 2)
    }
  }
  turf(c, rnd, venue)
  for (const d of [1, -1]) paintGoal(c, d)
  return c.canvas
}

export function atmosphere(c, t, still, venue = 0) {
  c.save()
  c.lineCap = 'round'
  for (let i = 0; i < 8; i++) {
    const d = i < 4 ? -1 : 1
    const x = 800 + d * (156 + (i % 4) * 136),
      y = 120 + Math.cos(i) * 3
    line(c, ink, 2, x, y + 16, x, y - 23)
    const f = still ? 0 : Math.cos(t * 5 + i) * 4
    const col = d < 0 ? '#ff3d20' : '#154df9'
    poly(
      c,
      col,
      x,
      y - 22,
      x + 18,
      y - 20 + f,
      x + 39,
      y - 23 + f,
      x + 37,
      y - 3 + f,
      x + 19,
      y - 1 + f,
      x,
      y - 3
    )
    line(c, white, 4, x + 3, y - 13, x + 19, y - 10 + f, x + 35, y - 13 + f)
  }
  if (venue !== 2)
    for (let i = 0; i < 5; i++) {
      const x = ((t * (13 + i) + i * 61 + 272) % 1640) - 16,
        y = 47 + Math.sin(t * 0.6 + i) * 10 + i * 7
      const a = Math.cos(t * 4 + i) * 4
      line(c, '#05439291', 3, x - 10, y - a, x - 5, y - 1, x, y + 3, x + 5, y - 1, x + 10, y - a)
      line(c, white, 2, x - 10, y - a - 1, x - 5, y - 2, x, y + 2, x + 5, y - 2, x + 10, y - a - 1)
    }
  if (!still)
    for (let i = 0; i < 78; i++) {
      const phase = (t * 1.06 + i * 0.79) % 3
      if (phase > 0.8) continue
      const x = (i * 287 + 85) % 1596,
        y = 179 + ((i * 173) % 623)
      spark(c, x, y, Math.sin((phase / 0.8) * Math.PI) * (x < 140 || x > 1460 ? 9 : 4), '#f6ffffac')
    }
  c.restore()
}
