import { TEAMS, KITS, CAST, TYPES, clamp, charged, sweet } from './roster.js'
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
  face
} from './draw.js'

function crest(c, x, y, team) {
  c.save()
  c.translate(x, y)
  if (!team) {
    const a = []
    for (let i = 0; i < 20; i++) {
      const r = i % 2 ? 13 : 22
      a.push(Math.cos(i * Math.PI * 0.1) * r, Math.sin(i * Math.PI * 0.1) * r)
    }
    poly(c, yellow, ...a)
    oval(c, '#f74729', 0, 0, 10)
    oval(c, white, 0, 0, 7)
  } else {
    poly(
      c,
      ink,
      -22,
      11,
      -15,
      -4,
      -2,
      -11,
      0,
      -22,
      7,
      -18,
      10,
      -10,
      20,
      -5,
      23,
      4,
      12,
      10,
      -5,
      11,
      -16,
      18,
      -11,
      9
    )
    poly(c, white, -17, 9, -6, 3, 2, 4, 11, 3, 20, 1, 13, 7, -6, 9)
    oval(c, aqua, 9, -4, 4, 2.5)
  }
  c.restore()
}
function scoreboard(c, g) {
  const n = Math.ceil(g.remaining)
  const time = String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0')
  poly(c, white, 468, 20, 1132, 20, 1111, 86, 489, 86)
  poly(c, ink, 473, 23, 1127, 23, 1108, 83, 492, 83)
  for (let team = 0; team <= 1; team++) {
    const d = team === 1 ? 1 : -1
    const col = KITS[team]
    box(c, ramp(c, 0, 27, 0, 79, col.main, col.dark), team ? 942 : 488, 27, 170, 51, d * 8)
    box(c, col.main, team ? 951 : 484, 27, 165, 4, d)
    text(c, TEAMS[team].toUpperCase(), 800 + d * 207, 52, 34, white, 'center', -0.11, 2)
    crest(c, 800 + d * 274, 52, team)
    text(c, g.score[team], 800 + d * 106, 51, 49, white, 'center', 0)
  }
  poly(c, ink, 714, 14, 886, 14, 874, 90, 726, 90)
  poly(c, g.extra ? yellow : white, 720, 19, 880, 19, 870, 85, 730, 85)
  text(
    c,
    g.extra ? 'GOLDEN' : time,
    800,
    51,
    g.extra ? 37 : 50,
    n < 11 && !g.extra ? '#d73121' : ink,
    'center',
    0
  )
}

function tidePanel(c, tide, t) {
  const d = tide.dir
  const active = tide.warning || tide.active
  const face = active ? yellow : white
  box(c, '#fff', 37, 27, 211, 56, 5)
  box(c, ink, 39, 29, 207, 52, 5)
  c.save()
  c.translate(70, 55)
  c.scale(d, 1)
  poly(
    c,
    active ? yellow : aqua,
    -20,
    10,
    -12,
    3,
    -7,
    -8,
    -1,
    -14,
    9,
    -15,
    17,
    -11,
    21,
    -3,
    16,
    -4,
    10,
    0,
    10,
    5,
    15,
    10
  )
  poly(c, ink, -14, 10, -3, 6, 2, 0, 1, 7, 6, 10)
  c.restore()
  text(
    c,
    active ? (tide.warning ? 'SURGE IN' : 'SURGE') : 'NEXT SURGE',
    102,
    47,
    20,
    face,
    'left',
    -0.08
  )
  text(
    c,
    tide.active ? (d > 0 ? '»»»' : '«««') : Math.ceil(tide.wait) + 's',
    227,
    52,
    26,
    face,
    'right',
    -0.06
  )
  box(c, '#235686', 98, 64, 125, 5, 1)
  box(
    c,
    active ? yellow : aqua,
    98,
    64,
    125 * (tide.active ? 1 + tide.wait / 4 : 1 - tide.wait / 8),
    5,
    1
  )
  if (tide.warning) {
    const x = d > 0 ? 35 : 1565
    for (let i = 0; i < 6; i++)
      text(
        c,
        d > 0 ? '»' : '«',
        x + Math.sin(t * 8) * 4 * d,
        278 + i * 70,
        53,
        yellow,
        'center',
        0,
        6
      )
  }
}
function playerPanel(c, p, heads) {
  const col = p.type.color
  box(c, white, 48, 812, 332, 77, 8)
  box(c, ink, 50, 814, 328, 73, 8)
  box(c, '#c12a22', 53, 817, 78, 66, 7)
  box(c, '#ff4d26', 56, 817, 72, 48, 6)
  face(c, heads, p.id, 84, 882, 84)
  text(c, p.name.toUpperCase(), 145, 840, 37, white, 'left')
  text(c, '#' + p.type.number, 220, 843, 22, '#bddeff', 'left')
  text(c, p.type.skill.toUpperCase(), 143, 870, 21, col, 'left')
  const ready = !p.cool
  text(c, 'WAKE', 326, 840, 21, ready ? yellow : '#a3c6da')
  box(c, '#315272', 293, 860, 65, 9, 1)
  box(c, ready ? yellow : '#9fccff', 293, 860, 65 * (1 - p.cool / p.type.cool), 9, 1)
}
function hints(c, g, pad) {
  const h = g.ball.owner === g.player
  const receiving = g.ball.target === g.player && !g.ball.last?.keeper
  const ride = g.ball.ride && g.ball.ride.w === g.player.wake
  const hotkeys = pad ? ['LS', 'A', 'X', 'B'] : ['WASD', 'J', 'K', 'SPACE']
  const labels = [
    'Move',
    h ? (g.bankAim ? 'Lob' : 'Pass') : receiving ? 'Return' : 'Switch',
    h
      ? g.bankAim
        ? g.venue === 2 && Math.abs(g.aim) < 0.22
          ? 'Feed skyway'
          : 'Bank shot'
        : 'Shoot · hold for skill'
      : ride
        ? 'Finish'
        : 'Volley',
    h ? 'Wake ride' : 'Slide'
  ]
  let x = 1554
  for (let j = 3; j >= 0; j--) {
    const w = hotkeys[j].length > 2 ? 78 : 38
    const tw = [68, 84, h ? 220 : 80, h ? 116 : 68][j]
    x -= tw
    text(c, labels[j].toUpperCase(), x, 858, 25, white, 'left', -0.06, 3)
    x -= w + 10
    box(c, '#90acdc', x, 840, w, 38, 3)
    box(c, white, x, 840, w, 34, 3)
    text(c, hotkeys[j], x + w / 2, 856, 23, ink, 'center', -0.07)
    x -= 24
  }
  if (h) {
    const col = g.bankAim ? yellow : white
    const w = pad ? 44 : 76
    const msg = g.venue === 2 ? 'SKY PASS' : 'BANK'
    box(c, ink, 417, 833, 122 + w + (g.venue === 2 ? 38 : 0), 48, 5)
    box(c, col, 426, 839, w, 35, 3)
    text(c, pad ? 'LB' : 'SHIFT', 426 + w / 2, 856, 22, ink)
    text(c, msg, 437 + w, 857, 24, col, 'left')
  }
}
function banner(c, str, col, width, y, size = 31) {
  box(c, ink, 800 - width / 2 - 5, y - 26, width + 10, 55, 6)
  box(c, col, 800 - width / 2, y - 22, width, 45, 6)
  text(c, str, 800, y - 1, size, ink)
}
export function hud(c, g, heads, t, fx, pad) {
  if (g.practice) {
    const j = g.lesson
    box(c, white, 519, 21, 562, 65, 6)
    box(c, ink, 522, 24, 556, 59, 6)
    box(c, yellow, 524, 26, 206, 55, 6)
    text(c, 'PRACTICE  ' + (j + 1) + ' / 4', 627, 52, 31, ink)
    text(c, g.task.name.toUpperCase(), 908, 52, 37)
    box(c, ink, 45, 32, 220, 45, 4)
    for (let n = 0; n < 4; n++)
      box(
        c,
        n < j || (n === j && g.success && g.feedback) ? yellow : n === j ? white : '#47749a',
        58 + n * 50,
        46,
        43,
        17,
        2
      )
    playerPanel(c, g.player, heads)
    box(c, ink, 430, 812, 1120, 75, 6)
    text(c, g.prompt(pad), 988, 848, 32, g.feedback ? (g.success ? yellow : '#ffaf8e') : white)
    if (g.feedback)
      banner(c, g.success ? 'NICE WORK!' : 'TRY AGAIN', g.success ? yellow : white, 240, 698)
    else if (g.phase === 'ready') banner(c, 'READY', yellow, 166, 698)
    else if (fx.caption?.life > 0) banner(c, fx.caption.label, fx.caption.col, 352, 698)
    return
  }
  scoreboard(c, g)
  if (g.cup) {
    box(c, ink, 710, 89, 180, 31, 4)
    text(
      c,
      'TIDE CUP   /   ' + (g.venue === 2 ? 'FINAL' : '0' + (g.venue + 1)),
      800,
      104,
      20,
      yellow
    )
  }
  tidePanel(c, g.tide, t)
  playerPanel(c, g.player, heads)
  if (g.phase === 'goal') {
    box(c, ink, 1330, 835, 213, 45, 5)
    box(c, white, 1342, 840, 94, 34, 3)
    text(c, pad ? 'A' : 'ENTER', 1389, 857, 23, ink)
    text(c, 'SKIP', 1488, 858, 26)
  } else hints(c, g, pad)
  if (g.phase === 'goal') {
    const q = g.lastGoal
    const k = q.own
      ? 'OWN GOAL'
      : q.kind === 'wake'
        ? 'WAKE RIDE'
        : ['Cyclone', 'Breaker', 'Skyfall', 'Skyway', 'Bank shot', 'Fire bank'].includes(q.kind)
          ? q.kind.toUpperCase()
          : ''
    const label = CAST[q.team][q.id % 4].toUpperCase()
    c.save()
    c.translate(800, 431)
    const s = clamp((2.32 - g.wait) * 6, 0.52, 1)
    c.scale(s, s)
    c.rotate(-0.082)
    box(c, ink, -311, -64, 622, 151, 29)
    box(c, KITS[q.team].main, -309, -74, 618, 145, 30)
    for (const d of [-1, 1])
      for (let i = 0; i < 3; i++)
        poly(
          c,
          i % 2 ? white : yellow,
          d * 250,
          i * 41 - 58,
          d * (431 + (i % 2) * 73),
          i * 36 - 36,
          d * 250,
          i * 41 - 27
        )
    const cw = q.call.length * 16 + 58
    box(c, ink, -cw / 2, -126, cw, 46, 6)
    text(c, q.call, 0, -105, 32, white)
    text(c, 'GOAL!', 0, -17, 172, yellow, 'center', -0.19, 16)
    box(c, ink, -214, 54, 428, 56, 9)
    if (!q.own && q.id != null) face(c, heads, q.id, -255, 109, 119)
    text(
      c,
      TEAMS[q.team].toUpperCase() + '  /  ' + (q.own ? k : label + (k ? '  ·  ' + k : '')),
      0,
      80,
      33
    )
    c.restore()
  } else if (g.phase === 'ready') {
    if (!g.serving) banner(c, 'SUNS   »   ATTACK RIGHT', yellow, 340, 706)
    else banner(c, 'ORCAS KICK OFF', white, 270, 706)
  } else if (fx.caption?.life > 0) {
    const a = fx.caption
    c.globalAlpha = Math.min(1, a.life * 6)
    const cy = g.ball.y > 160 ? 151 : 758
    const width = a.label.length * 17 + 51
    banner(c, a.label, a.col, width, cy, 29)
    if (a.id != null) {
      const x = 800 - width / 2 - 8
      c.save()
      c.translate(x, cy)
      c.scale(a.team ? -1 : 1, 1)
      face(c, heads, a.id, 0, 32, 80)
      c.restore()
    }
    c.globalAlpha = 1
  }
}
