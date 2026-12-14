// A repeatable variety check for the automated pilot. Node only, no painting.
import { Match } from '../src/match.js'
import { pilot } from './pilot.js'
import { revision, save } from './harness.js'
import assert from 'node:assert/strict'

const report = {
  revision: await revision(),
  date: new Date().toISOString(),
  engine: 'Node ' + process.version,
  matches: []
}
for (const venue of [0, 1, 2]) {
  const sample = {
    venue,
    flights: 0,
    rails: 0,
    bankShots: [0, 0],
    guards: 0,
    maxTicks: 0,
    goalKinds: {},

    seedRange: [1, 128],
    wins: [0, 0],
    goals: [0, 0],
    extraTime: 0,
    scorelines: {},
    rides: [0, 0],
    finishes: [0, 0],
    volleys: [0, 0],
    tackles: [0, 0],
    saves: [0, 0],
    shots: [0, 0]
  }
  for (let seed = sample.seedRange[0]; seed <= sample.seedRange[1]; seed++) {
    const m = new Match(seed, venue, true)
    let tick = 0,
      guard = false,
      goal = null
    for (; tick < 43200 && m.phase !== 'result'; tick++) {
      m.step(pilot(m))
      if (m.players[3].guard || m.players[7].guard) guard = true
      if (m.phase === 'goal' && m.lastGoal !== goal) {
        goal = m.lastGoal
        const key = (goal.own ? 'own ' : '') + (goal.kind || 'scramble')
        sample.goalKinds[key] = (sample.goalKinds[key] || 0) + 1
      }
      if (tick % 24 === 0) {
        assert.ok(Number.isFinite(m.ball.x + m.ball.y + m.ball.z))
        assert.ok(m.wakes.length <= 24)
        assert.ok([m.ball.owner, m.ball.ride, m.ball.lift].filter(Boolean).length <= 1)
        for (const p of m.players) assert.ok(Math.abs(p.x) <= 650 && Math.abs(p.y) <= 380)
      }
    }
    sample.guards += Number(guard)
    sample.maxTicks = Math.max(tick, sample.maxTicks)
    sample.rails += m.stats.rails
    sample.flights += m.stats.flights
    assert.equal(m.phase, 'result', 'seed ' + seed)
    assert.notEqual(m.score[0], m.score[1])
    sample.wins[Number(m.score[1] > m.score[0])]++
    const key = m.score.join('–')
    sample.scorelines[key] = (sample.scorelines[key] || 0) + 1
    sample.extraTime += Number(m.extra)
    for (const side of [0, 1]) {
      sample.goals[side] += m.score[side]
      for (const k of ['rides', 'finishes', 'volleys', 'tackles', 'saves', 'shots', 'bankShots'])
        sample[k][side] += m.stats[k][side]
    }
  }
  report.matches.push(sample)
  console.log({ ...sample, scorelines: Object.keys(sample.scorelines).length })
}
await save('series', report)
