import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../src/match.js'
import { Input } from '../src/input.js'
import { STEP, HALF } from '../src/roster.js'
import { moveBall, shoot } from '../src/ball.js'
import { carve, extend } from '../src/tide.js'
import { bankLine, gates, tryGate, bankBoost } from '../src/venues.js'
import { TideCup } from '../src/cup.js'
import { decide } from '../src/ai.js'

function clear(venue) {
  const g = new Match(1, venue)
  g.phase = 'play'
  g.ball.owner = null
  for (const p of g.players) p.stun = 10
  return g
}
function ticks(g, n) {
  for (let i = 0; i < n && g.phase === 'play'; i++) moveBall(g, STEP)
}
test('released direction and bank modifier survive a fast key-up before the next tick', () => {
  const i = new Input()
  for (const code of ['ShiftLeft', 'ArrowDown', 'KeyK']) i.key(code, true)
  for (const code of ['KeyK', 'ArrowDown', 'ShiftLeft']) i.key(code, false)
  const g = new Match(1)
  g.step(i.consume())
  assert.equal(g.ball.kind, 'Bank shot')
  assert.ok(g.ball.vy > 0)
  assert.equal(i.consume().release, false)
})
test('bank prediction reaches the specified wall then the opposite post on either end', () => {
  for (const venue of [0, 1])
    for (const team of [0, 1])
      for (const aim of [-1, 1]) {
        const g = clear(venue),
          p = g.players[team * 4]
        p.x = -p.dir * 33
        p.y = 0
        const route = bankLine(p, aim, venue)
        p.charge = 0.725
        shoot(g, p, aim, null, true)
        for (let i = 0; !g.stats.banks && i < 180; i++) ticks(g, 1)
        assert.ok(Math.abs(g.ball.x - route.hit) < 9)
        assert.equal(g.ball.punch, venue)
        assert.equal(Math.sign(g.ball.vy), -aim)
        ticks(g, 220)
        assert.equal(g.score[team], 1)
        assert.ok(Math.abs(g.lastGoal.crossing.y - route.target) < 16)
      }
})
test('fire rails exclude lofts, slow balls and hits outside their strip', () => {
  const m = clear(1)
  const b = m.ball
  Object.assign(b, { z: 75, x: 0, vx: 840, vy: -90 })
  assert.equal(bankBoost(m, b), false)
  b.z = 1
  b.x = 588
  assert.equal(bankBoost(m, b), false)
  b.x = 0
  b.vx = 5
  assert.equal(bankBoost(m, b), false)
  b.vx = 840
  assert.ok(bankBoost(m, b))
  assert.equal(b.punch, 1)
  assert.ok(Math.hypot(b.vx, b.vy) >= 1229)
  assert.equal(bankBoost(m, b), false)
})
test('each Skyway travels visibly above midfield, can charge, and cannot immediately loop', () => {
  for (const side of [0, 1])
    for (const hot of [true, false]) {
      const m = clear(2),
        b = m.ball
      Object.assign(b, gates[side], { vx: 570, z: 40 })
      assert.equal(tryGate(m, b), false)
      b.z = 3
      assert.ok(tryGate(m, b))
      if (hot) m.tide = { active: true, x: 0, dir: 1 }
      ticks(m, 43)
      assert.ok(b.z > 172 && Math.abs(b.x) < 8)
      ticks(m, 44)
      assert.equal(b.lift, null)
      assert.equal(b.x, gates[1 - side].x)
      assert.equal(b.punch, Number(hot))
      assert.ok(Math.abs(Math.hypot(b.vx, b.vy) - (hot ? 1540 : 1140)) < 0.01)
      assert.equal(tryGate(m, b), false)
      assert.equal(Math.sign(b.vx), side ? -1 : 1)
    }
})
test('a wake at the exit takes a Skyway immediately and can turn the shot back', () => {
  const m = clear(2),
    b = m.ball
  Object.assign(b, gates[0], { vx: 500, z: 5 })
  const p = { id: 4, team: 1, ...gates[1], sx: -1, sy: 0 }
  const w = carve(p, 6)
  p.x -= 140
  extend(w, p)
  w.drawing = false
  m.wakes = [w]
  assert.ok(tryGate(m, b))
  ticks(m, 87)
  assert.equal(b.ride.w, w)
  assert.equal(b.last.id, 4)
  ticks(m, 29)
  assert.ok(b.vx < 0)
})
test('keeper anticipates a repeated scorer and leaves the opposite side open', () => {
  for (const team of [0, 1]) {
    const g = new Match(10, 1)
    for (let i = 0; i < 2; i++) {
      g.kickoff(team)
      const p = g.ball.owner
      Object.assign(g.ball, { x: HALF * p.dir, y: -101, kind: 'Cyclone' })
      g.goal(team)
    }
    g.kickoff(team)
    const p = g.ball.owner,
      keeper = g.players[team ? 3 : 7]
    p.charge = 0.47
    const guard = decide(g, keeper)
    assert.ok(guard.y < -0.76)
    assert.equal(keeper.guard, -1)
    g.ball.last = g.ball.owner = g.players[p.id + 1]
    g.ball.owner.charge = 0.47
    decide(g, keeper)
    assert.equal(keeper.guard, 0)
  }
})
test('the opener stays repeatable, the third identical Cyclone is saved', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const g = new Match(seed)
    for (let i = 0; i < 3; i++) {
      if (i) g.kickoff(0)
      for (let j = 0; j < 200 && g.phase !== 'goal'; j++)
        g.step({ x: 0, y: 0, aim: -1, shoot: j < 85, release: j === 85 })
      assert.equal(g.score[0], Math.min(i + 1, 2))
    }
    assert.ok(g.stats.saves[1])
  }
})
test('skipping a celebration hands kickoff to the captain without spending live time', () => {
  for (const v of [0, 1, 2]) {
    const g = new Match(1, v)
    g.goal(0)
    g.step({ skip: true })
    assert.equal(g.phase, 'goal')
    for (let i = 0; i < 41; i++) g.step()
    g.step({ skip: true })
    assert.equal(g.phase, 'ready')
    assert.equal(g.ball.owner.id, 4 + v)
    assert.equal(g.remaining, 90)
  }
})
test('cup progress survives reload, counts a trophy once and ignores retries and exhibitions', () => {
  let data = null
  const store = {
    getItem: () => data,
    setItem: (k, v) => {
      data = v
    }
  }
  const cup = new TideCup(store)
  const won = (venue, cup = true) => ({ venue, phase: 'result', cup, score: [2, 1] })
  cup.record(won(0, false))
  cup.record(won(1))
  cup.record({ ...won(0), score: [1, 2] })
  assert.equal(cup.next, 0)
  cup.record(won(0))
  const load = new TideCup(store)
  assert.equal(load.next, 1)
  load.record(won(1))
  const last = won(2)
  load.record(last)
  load.record(last)
  assert.equal(load.titles, 1)
  assert.equal(new TideCup(store).next, 0)
  load.record(won(0))
  assert.deepEqual(load.scores, [[2, 1]])
  assert.equal(load.titles, 1)
})
test('unavailable or corrupt storage still allows local progression', () => {
  for (const storage of [
    undefined,
    { getItem: () => '{broken' },
    { getItem: () => '{"scores":[["wrong",1]]}' }
  ]) {
    const cup = new TideCup(storage)
    assert.equal(cup.next, 0)
    cup.record({ cup: true, phase: 'result', score: [3, 1], venue: 0 })
    assert.equal(cup.next, 1)
    assert.equal(cup.persistent, false)
  }
})
