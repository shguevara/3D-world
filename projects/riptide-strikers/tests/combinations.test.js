import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../src/match.js'
import { Practice } from '../src/practice.js'
import { Highlights, atTime } from '../src/highlights.js'
import { carve, extend } from '../src/tide.js'
import { camera } from '../src/replay-scene.js'

function run(g, ticks, command = () => ({ x: 0, y: 0 }), capture) {
  for (let i = 0; i < ticks; i++) {
    g.step(command(i))
    capture?.sample(g)
  }
}
test('one-two queues on the intended receiver, then returns control and the ball', () => {
  for (const y of [-1, 1]) {
    const g = new Match(1)
    run(g, 24, (i) => ({ x: 0, y: i === 0 ? y : 0, pass: i === 0 || i === 16 }))
    assert.equal(g.ball.target, g.player)
    assert.equal(g.ball.returnTo, g.players[0])
    run(g, 94)
    assert.equal(g.ball.owner, g.players[0])
    assert.equal(g.player, g.players[0])
    assert.equal(g.stats.passes[0], 2)
    assert.equal(g.stats.oneTwos[0], 1)
  }
})
test('return pass cannot pull the ball out of a rival wake', () => {
  const g = new Match(2)
  run(g, 10, (i) => ({ x: 0, y: -1, pass: i === 0 || i === 8 }))
  const p = { x: g.ball.x, y: g.ball.y, id: 5, sx: 1, sy: 0, team: 1 }
  const w = carve(p, ++g.wid)
  p.x += 120
  extend(w, p)
  w.drawing = false
  g.wakes.push(w)
  g.step()
  assert.equal(g.ball.returnTo, null)
  assert.equal(g.ball.ride.w, w)
  assert.equal(g.stats.oneTwos[0], 0)
})
test('an early slide kick goes low, the late window activates the owner’s skill', () => {
  for (const timing of [9, 35]) {
    const g = new Match(13)
    run(g, 40, (i) => ({ x: 1, y: 0, slide: i === 0, release: i === timing }))
    assert.equal(g.ball.ride.finish.timed, timing === 35)
    run(g, 18)
    assert.equal(g.stats.finishes[0], 1)
    assert.equal(g.stats.skills[0], Number(timing === 35))
  }
})
test('a clash breaks an armed finish without destroying the rolling ball', () => {
  const g = new Match(3)
  run(g, 30, (i) => ({ x: 1, y: 0, slide: i === 0, release: i === 27 }))
  assert.ok(g.ball.ride.finish)
  const rival = g.players[4]
  rival.x = g.player.x + 35
  rival.y = g.player.y
  g.startSlide(rival, { x: -1, y: 0 })
  g.bump(g.player, rival)
  run(g, 36)
  assert.equal(g.stats.finishes[0], 0)
  assert.ok(Number.isFinite(g.ball.x) && g.events.some((e) => e.name === 'clash'))
})
test('practice holds for an input and retries an early kick without losing the lesson', () => {
  const g = new Practice()
  run(g, 700)
  assert.equal(g.phase, 'ready')
  run(g, 350, (i) => ({ x: 0, y: 0, pass: i === 0 || i === 23 }))
  assert.equal(g.lesson, 1)
  run(g, 285, (i) => ({ x: 0, y: 0, slide: i === 0, release: i === 3 }))
  assert.equal(g.lesson, 1)
  assert.equal(g.attempts[1], 2)
  assert.equal(g.phase, 'ready')
})
test('practice advances through four real match interactions including a keeper', () => {
  const g = new Practice()
  for (let j = 0; j < 4; j++) {
    assert.equal(g.lesson, j)
    run(g, 330, (i) => ({
      x: 0,
      y: -1,
      pass: i === 0 || i === 20,
      slide: i === 0,
      release: i === [0, 36, 85, 85][j],
      shoot: i < 85
    }))
  }
  assert.deepEqual(g.attempts, [1, 1, 1, 1])
  assert.equal(g.stats.oneTwos[0], 1)
  assert.equal(g.stats.finishes[0], 1)
  assert.equal(g.stats.volleys[0], 1)
  assert.equal(g.lastGoal.perfect, true)
  assert.equal(g.phase, 'result')
})
test('replay snapshots preserve air height, exact goal crossing and immutable runner positions', () => {
  const g = new Match(80),
    h = new Highlights()
  h.sample(g)
  run(g, 190, (i) => ({ x: 0, y: i === 85 ? -1 : 0, shoot: i < 85, release: i === 85 }), h)
  assert.equal(h.clips.length, 1)
  const clip = h.clips[0],
    f = atTime(clip, clip.impact - 0.36)
  assert.equal(f.ball.kind, 'Cyclone')
  assert.ok(f.ball.z > 0)
  assert.equal(atTime(clip, clip.impact).ball.x, 650)
  const pos = f.players[0].x
  g.players[0].x = 629
  run(g, 600, undefined, h)
  assert.equal(atTime(clip, clip.impact - 0.36).players[0].x, pos)
  for (let k = 0; k < 12; k++) {
    const cam = camera(clip, f, { yaw: (k * Math.PI) / 6, pitch: 0.22, distance: 600 })
    const center = cam.point(f.ball.x, f.ball.y, f.ball.z)
    assert.ok(center.every(Number.isFinite) && center[3] > 96)
  }
})
test('rolling history bounds memory and discards earlier plays on a new kickoff', () => {
  const h = new Highlights(),
    g = new Match()
  for (let j = 0; j < 22; j++) {
    g.kickoff(0)
    h.sample(g)
    g.phase = 'play'
    for (let k = 0; k < 620; k++) {
      g.time += 1 / 120
      h.sample(g)
    }
    g.goal(0)
    h.sample(g)
  }
  assert.equal(h.clips.length, 16)
  for (const clip of h.clips) {
    assert.ok(clip.impact <= 3.801 && clip.frames.length <= 230)
    assert.equal(clip.frames.filter((x) => x.ball.x > 600).length, 1)
  }
})
