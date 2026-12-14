// A repeatable variety check for the automated pilot. Node only, no painting.
import { Match } from '../src/match.js'
import { pilot } from './pilot.js'
import { revision, save } from './harness.js'
import assert from 'node:assert/strict'

const sample = {
  revision: await revision(),
  date: new Date().toISOString(),
  engine: 'Node ' + process.version,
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
  const m = new Match(seed)
  for (let tick = 0; tick < 43200 && m.phase !== 'result'; tick++) m.step(pilot(m))
  assert.equal(m.phase, 'result', 'seed ' + seed)
  assert.notEqual(m.score[0], m.score[1])
  sample.wins[Number(m.score[1] > m.score[0])]++
  const key = m.score.join('–')
  sample.scorelines[key] = (sample.scorelines[key] || 0) + 1
  sample.extraTime += Number(m.extra)
  for (const side of [0, 1]) {
    sample.goals[side] += m.score[side]
    for (const k of ['rides', 'finishes', 'volleys', 'tackles', 'saves', 'shots'])
      sample[k][side] += m.stats[k][side]
  }
}
console.log(sample)
await save('series', sample)
