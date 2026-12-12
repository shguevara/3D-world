import test from 'node:test'
import assert from 'node:assert/strict'
import { Movement, FULL, clock, train } from '../src/movement.js'
function close(a, b, eps = 1e-8) {
  assert.ok(Math.abs(a - b) < eps, a + ' ≠ ' + b)
}
test('M01 / A02 · post-bank baseline and alternating releases', () => {
  const m = new Movement(),
    s = m.snapshot()
  assert.deepEqual(
    [s.n, s.q, s.u, s.active, s.reserve, clock(s.indicated)],
    [0, 0, 0.18, 'Entry', 468000, '10:08:00']
  )
  m.update(0.2)
  assert.equal(m.snapshot().active, 'Exit')
  m.update(0.2)
  const { a, n, active } = m.snapshot()
  assert.deepEqual([n, active], [2, 'Entry'])
  close(a.escape, -24)
  close(a.fourth, 2.4)
})
test('M02 / A01 · minute, hour and day', () => {
  for (const t of [60, 3600, 86400]) {
    const m = new Movement()
    m.update(t)
    const { a, n, u } = m.snapshot()
    assert.equal(n, t * 5)
    close(u, 0.18)
    close(a.seconds, 6 * t)
    close(a.minute - 48, t / 10)
    close(a.hour - 304, t / 120)
  }
})
test('M03 / A03 · signed ratios through a release, locked periods', () => {
  const m = new Movement()
  for (let i = 1; i <= 400; i++) {
    const before = m.snapshot()
    m.update(0.001)
    const { a, phase, q } = m.snapshot()
    assert.ok(q >= before.q)
    if ([0, 3, 4].includes(before.phase) && [0, 3, 4].includes(phase)) close(q, before.q)
    for (let j = 1; j < train.length; j++)
      close(a[train[j][0]], (-a[train[j - 1][0]] * train[j - 1][1]) / train[j][2])
    close(a.cannon, a.centre)
    close(a.intermediate, -a.cannon / 3)
    close(a.hourWheel, -a.intermediate / 4)
  }
})
test('M04 / A04 · phase order, single commit, cycle parity and continuity', () => {
  const m = new Movement()
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 5; j++) {
      const prev = m.snapshot()
      m.step()
      const s = m.snapshot()
      assert.equal(s.phase, j)
      assert.equal(s.n, i + (j >= 3 ? 1 : 0))
      close(s.q, i + [0, 0, 0.8, 1, 1][j])
      assert.equal(s.releasing, i % 2 ? 'Exit' : 'Entry')
      assert.equal(s.active, s.n % 2 ? 'Exit' : 'Entry')
      if (j === 0) assert.equal(s.fork, prev.fork)
      m.update(100)
      assert.deepEqual(m.snapshot(), s)
    }
  }
  m.play()
  m.update(0.163999)
  const b = m.snapshot().balance
  m.update(0.000001)
  close(m.snapshot().balance, b, 0.00002)
})
test('M05 / A05 · equivalent elapsed time across render cadences', () => {
  const ref = new Movement()
  ref.update(60.18)
  for (const seq of [[1 / 30], [1 / 60], [1 / 120], [0.012, 0.094, 0.001, 0.125, 2.3]]) {
    const m = new Movement()
    let left = 60.18,
      i = 0
    while (left > 1e-10) {
      const d = Math.min(left, seq[i++ % seq.length])
      m.update(d)
      left -= d
    }
    assert.deepEqual(m.snapshot(), ref.snapshot())
  }
  const m = new Movement()
  m.setSpeed(0.25)
  m.update(4)
  assert.equal(m.snapshot().t, 1)
})
test('M06 · pause in every phase and reset', () => {
  const m = new Movement()
  for (let i = 0; i < 5; i++) {
    m.step()
    m.pause()
    const s = m.snapshot()
    m.update(5)
    assert.deepEqual(m.snapshot(), s)
  }
  m.wind()
  m.hold()
  m.setSpeed(0.1)
  m.reset()
  assert.deepEqual(m.snapshot(), new Movement().snapshot())
})
test('M07 / A06 · terminal bank, restart, winding limits and pending preset', () => {
  const m = new Movement()
  m.nearEmpty()
  m.update(0.994)
  assert.equal(m.snapshot().n, 5)
  assert.equal(m.reserve, 0)
  assert.equal(m.wind(), false)
  m.update(100)
  const s = m.snapshot()
  assert.equal(s.status, 'depleted')
  assert.equal(s.n, 5)
  close(s.u, 0.18)
  m.step()
  m.update(10)
  assert.deepEqual(m.snapshot(), s)
  m.wind()
  assert.equal(m.reserve, FULL / 10)
  m.update(4)
  assert.deepEqual(m.snapshot().a, s.a)
  m.restart()
  m.update(0.17)
  assert.equal(m.snapshot().releasing, 'Exit')
  m.nearEmpty()
  m.update(2)
  assert.equal(m.snapshot().n, 11)
  for (let i = 0; i < 10; i++) m.wind()
  const max = m.snapshot()
  assert.equal(max.reserve, FULL)
  assert.equal(m.wind(), false)
  assert.deepEqual(m.snapshot(), max)
})
test('M08 · safe hold vs pause and phase inspection', () => {
  const m = new Movement()
  m.hold()
  assert.equal(m.status, 'stopped')
  m.restart()
  m.step()
  assert.equal(m.wind(), false)
  m.hold()
  assert.equal(m.status, 'pending')
  m.update(1)
  assert.equal(m.snapshot().n, 0)
  m.play()
  m.update(90)
  assert.equal(m.snapshot().n, 1)
  assert.equal(m.status, 'stopped')
  assert.equal(m.safe, true)
  m.restart()
  m.update(0.2)
  assert.equal(m.snapshot().n, 2)
})
