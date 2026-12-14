import test from 'node:test'
import assert from 'node:assert/strict'
import { Match, neutral } from '../src/match.js'
import { moveBall, possess, shoot } from '../src/ball.js'
import { STEP, HALF, GOAL, SIDE, len } from '../src/roster.js'
import { updateSea, tideAt, carve, extend, catchWake } from '../src/tide.js'
import { Input } from '../src/input.js'
import { pilot } from './pilot.js'
function world(seed = 71) {
  const g = new Match(seed)
  g.phase = 'play'
  return g
}
function walk(g, n, cmd = neutral) {
  for (let j = 0; j < n; j++) g.step(cmd)
}
function travel(g, n) {
  for (let j = 0; j < n && g.phase === 'play'; j++) moveBall(g, STEP)
}
function lane(g, id, x, y, dx, dy, n = 20) {
  const p = { id, x, y, sx: dx, sy: dy, team: id >> 2 }
  const w = carve(p, ++g.wid)
  for (let i = 1; i <= n; i++) {
    p.x += dx * 10
    p.y += dy * 10
    extend(w, p)
  }
  w.drawing = false
  g.wakes.push(w)
  return w
}
function alone(g) {
  for (const p of g.players) p.stun = 100
  g.ball.owner = null
}
test('down, tap and release reach the next 120 Hz tick once', () => {
  const input = new Input(),
    g = new Match()
  const before = g.player.x
  input.key('KeyD', true)
  g.step(input.consume())
  assert.ok(g.player.x > before)
  input.key('KeyK', true)
  input.key('KeyK', false)
  g.step(input.consume())
  assert.equal(g.ball.kind, 'shot')
  assert.equal(input.consume().release, false)
  input.key('Space', true)
  assert.equal(input.consume().slide, true)
  assert.equal(input.consume().slide, false)
})
test('passes reach the directed receiver while direction stays held, low and lofted', () => {
  for (const y of [-1, 1])
    for (const lob of [false, true]) {
      const g = world(),
        cmd = { x: 0, y, lob }
      g.step({ ...cmd, pass: true })
      assert.equal(g.player.id, y === -1 ? 1 : 2)
      walk(g, 22, cmd)
      assert.equal(g.ball.z > 24, lob)
      walk(g, 88, cmd)
      assert.equal(g.ball.owner, g.player)
    }
})
test('switch picks another runner and a buffered volley fires on receipt', () => {
  const g = world()
  g.ball.owner = null
  g.ball.x = 130
  g.step({ x: 0, y: 0, pass: true })
  assert.notEqual(g.player.id, 0)
  const p = g.player
  Object.assign(g.ball, { x: p.x, y: p.y })
  g.step({ x: 0, y: 0, release: true })
  g.step()
  assert.equal(g.ball.kind, 'shot')
})
test('steering bends a slide, exits along the visible tangent, then expires', () => {
  const g = world()
  g.step({ x: 1, y: 0, slide: true })
  const w = g.wakes[0]
  assert.ok(g.ball.ride)
  walk(g, 50, { x: 0, y: 1 })
  assert.ok(w.dy > 0.88)
  walk(g, 4)
  assert.equal(g.ball.ride, null)
  assert.ok(g.ball.vy > 825)
  assert.equal(g.stats.rides[0], 1)
  for (let i = 0; i < 55; i++) updateSea(g, STEP)
  assert.ok(!g.wakes.includes(w))
})
test('contact turns a tackle into a ride and releases a recovering rival', () => {
  const g = world(),
    p = g.player,
    q = g.players[4]
  q.x = p.x + 49
  q.y = p.y
  possess(g, q)
  g.step({ x: 1, y: 0, slide: true })
  assert.ok(q.stun && g.ball.ride && !g.ball.owner)
  const x = q.x
  walk(g, 9)
  assert.ok(q.x > x)
  walk(g, 72)
  assert.equal(q.stun, 0)
  assert.equal(g.stats.tackles[0], 1)
})
test('head-on slides spill both players and keep their unused paths', () => {
  const g = world(),
    a = g.players[1],
    b = g.players[4]
  b.x = a.x + 30
  b.y = a.y
  g.startSlide(a, { x: 1, y: 0 })
  g.startSlide(b, { x: -1, y: 0 })
  g.bump(a, b)
  assert.ok(a.stun && b.stun)
  assert.ok(g.wakes.every((w) => !w.drawing && !w.used))
})
test('low ball rides a rival wake. A carried ball and a high lob bypass it', () => {
  const g = world()
  const w = lane(g, 4, 0, 0, 1, 0)
  travel(g, 3)
  assert.equal(g.ball.owner, g.player)
  g.ball.owner = null
  g.ball.z = 78
  travel(g, 1)
  assert.equal(g.ball.ride, null)
  g.ball.z = 0
  travel(g, 1)
  assert.equal(g.ball.ride.w, w)
  assert.equal(g.ball.last.team, 1)
})
test('a crossing wake reroutes the ball exactly once per route and boosts the exit', () => {
  const g = world()
  alone(g)
  const w = lane(g, 0, -150, 0, 1, 0),
    cross = lane(g, 4, 0, -96, 0, 1)
  catchWake(g, w, 0)
  travel(g, 36)
  assert.ok(w.used && cross.used)
  assert.equal(g.ball.chain, 2)
  assert.ok(!g.ball.ride && g.ball.vy > 1120)
  assert.deepEqual(g.stats.rides, [1, 1])
})
test('a dormant slide can turn an incoming ball into a goal for either team', () => {
  for (const d of [1, -1]) {
    const g = world()
    alone(g)
    lane(g, d === 1 ? 0 : 4, d * 360, 69, d, 0)
    Object.assign(g.ball, { x: d * 451, y: 74, vx: -d * 622 })
    travel(g, 83)
    assert.equal(g.phase, 'goal')
    assert.equal(g.score[d === 1 ? 0 : 1], 1)
    assert.equal(g.lastGoal.kind, 'wake')
  }
})
test('surge has a warning, alternates, changes acceleration and ball travel, supercharges a wake', () => {
  assert.ok(tideAt(6).warning)
  assert.equal(tideAt(10).dir, -tideAt(22).dir)
  const wet = world(),
    dry = world()
  for (const g of [wet, dry]) {
    g.firstWave = 1
    g.time = g === wet ? 10 : 0
    updateSea(g, STEP)
    g.player.x = 0
    g.ball.owner = null
    g.move(g.player, { x: 0, y: 1 }, STEP)
    g.player.stun = 1
    travel(g, 15)
  }
  assert.ok(wet.ball.x > dry.ball.x + 4)
  assert.ok(wet.player.vy < dry.player.vy)
  const w = lane(wet, 0, -23, 0, 1, 0)
  updateSea(wet, STEP)
  assert.ok(w.hot > 2)
  catchWake(wet, w, 0)
  travel(wet, 31)
  assert.ok(wet.ball.perfect && wet.ball.vx > 1300)
})
test('Cyclone curls back and its release window adds speed', () => {
  for (const aim of [1, -1]) {
    const g = world()
    alone(g)
    const p = g.players[0]
    p.charge = 0.72
    shoot(g, p, aim)
    assert.equal(g.ball.kind, 'Cyclone')
    assert.ok(g.ball.perfect && g.ball.vx > 1100 && g.ball.spin * aim < 0)
    travel(g, 24)
    assert.ok(g.ball.y * aim > 123)
    travel(g, 34)
    assert.ok(g.ball.vy * aim < 0)
  }
})
test('Skyfall clears a defender and its splash stuns a nearby outfielder', () => {
  const g = world(),
    p = g.players[1],
    q = g.players[4]
  p.x = 0
  p.y = 0
  q.x = 535
  q.y = 68
  p.charge = 0.74
  shoot(g, p)
  travel(g, 25)
  assert.ok(g.ball.z > 130 && g.ball.dive)
  travel(g, 38)
  assert.equal(g.ball.dive, null)
  assert.ok(q.stun && g.events.some((e) => e.name === 'crash'))
})
test('Breaker knocks through the first outfielder and continues toward goal', () => {
  const g = world(),
    p = g.players[2],
    q = g.players[4]
  p.x = 0
  p.y = 0
  q.x = 200
  q.y = 0
  p.charge = 0.54
  shoot(g, p)
  travel(g, 24)
  assert.ok(q.stun && q.vx > 500)
  assert.ok(g.ball.x > q.x && g.ball.vx > 900 && g.ball.z < 10)
  assert.equal(g.ball.punch, 0)
})
test('boards, crossbar and ground redirect the ball, a low shot scores', () => {
  const g = world()
  alone(g)
  Object.assign(g.ball, { x: 61, y: SIDE - 2, vy: 555, z: 1, vz: -222 })
  travel(g, 1)
  assert.ok(g.ball.vy < 0 && g.ball.vz > 0)
  Object.assign(g.ball, { x: HALF - 1, y: GOAL - 1, vy: 0, vx: 451, z: 151 })
  travel(g, 1)
  assert.ok(g.ball.vx < 0)
  Object.assign(g.ball, { x: HALF - 1, y: 0, vy: 0, vx: 451, z: 14 })
  travel(g, 1)
  assert.equal(g.score[0], 1)
  walk(g, 290)
  assert.equal(g.ball.owner.team, 1)
})
test('keeper catches a central shot and distributes it', () => {
  const g = world()
  g.ball.owner = null
  Object.assign(g.ball, { x: 478, y: 0, vx: 678 })
  walk(g, 26)
  assert.equal(g.ball.owner?.id, 7)
  walk(g, 65)
  assert.equal(g.stats.saves[1], 1)
  assert.equal(g.stats.passes[1], 1)
})
test('a tie goes to golden goal, then a single goal ends the match', () => {
  const g = world()
  g.remaining = STEP
  g.step()
  assert.ok(g.extra)
  g.goal(1)
  walk(g, 281)
  assert.equal(g.phase, 'result')
})
test('an unattended game still has attacks, tackles and recoveries by autonomous players', () => {
  const g = new Match(137)
  walk(g, 120 * 98)
  assert.ok(g.stats.shots[1] > 0 && g.stats.tackles[1] > 0 && g.stats.tackles[0] > 0)
  assert.ok(g.stats.saves[0] + g.stats.saves[1] > 0)
  assert.ok(g.stats.passes[0] + g.stats.passes[1] > 0)
})
test('24 seeded matches finish with bounded bodies, AI shots, varied results and repeatable state', () => {
  const scores = new Set()
  let special = 0,
    defenses = 0,
    overtime = 0
  for (let seed = 1; seed <= 24; seed++) {
    const g = new Match(seed)
    for (let j = 0; j < 120 * 360 && g.phase !== 'result'; j++) {
      g.step(pilot(g))
      if (j % 12 === 0) {
        assert.ok(Number.isFinite(g.ball.x + g.ball.y + g.ball.z + g.ball.vx + g.ball.vy))
        for (const p of g.players) assert.ok(Math.abs(p.x) <= HALF && Math.abs(p.y) <= SIDE)
        assert.ok(g.wakes.length <= 24)
      }
    }
    assert.equal(g.phase, 'result')
    assert.notEqual(g.score[0], g.score[1])
    assert.ok(g.time >= 89.99)
    scores.add(g.score.join('-'))
    special += g.stats.skills.slice(4).reduce((x, y) => x + y)
    defenses += g.stats.saves[1]
    overtime += Number(g.extra)
  }
  assert.ok(scores.size > 4 && special > 0 && defenses > 0 && overtime > 0)
  const a = new Match(132),
    b = new Match(132)
  for (let i = 0; i < 3600; i++) {
    a.step(pilot(a))
    b.step(pilot(b))
  }
  assert.deepEqual(a.stats, b.stats)
  assert.deepEqual(a.score, b.score)
  assert.equal(a.ball.x, b.ball.x)
})
test('timed volley converts an airborne drive into the defender’s special', () => {
  const g = world()
  Object.assign(g.ball, { owner: null, x: 12, y: 0, z: 60, vx: -926 })
  g.step({ x: 0, y: -1, release: true })
  walk(g, 3)
  assert.equal(g.ball.kind, 'Cyclone')
  assert.ok(g.ball.vx > 930 && g.player.volleyCool > 0)
  assert.equal(g.stats.volleys[0], 1)
  const late = world()
  Object.assign(late.ball, { owner: null, x: 12, y: 0, z: 60, vx: -926 })
  walk(late, 4)
  assert.ok(late.ball.vx < 0)
})
