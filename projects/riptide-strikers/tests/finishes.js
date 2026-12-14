import { browserRun, save } from './harness.js'
import assert from 'node:assert/strict'

// A separate timed sequence ensures that each character's effects are sampled
// even if a normal match happens to be dominated by tackles or midfield play.
await browserRun(async (page, info) => {
  await page.click('[data-act=play]')
  await page.waitForFunction(() => gameTest.game)
  const report = await page.evaluate(async () => {
    const h = gameTest,
      paint = h.renderer.paint.bind(h.renderer)
    const names = ['Cyclone', 'Skyfall', 'Breaker']
    let turn = -1,
      step = 0,
      aim = 0,
      first,
      last = 0
    const counts = { Cyclone: 0, Skyfall: 0, Breaker: 0, goal: 0 }
    const times = []
    function reset() {
      turn++
      step = 0
      aim = turn % 3 === 1 ? -1 : 1
      h.reset(80 + turn)
    }
    reset()
    h.input.consume = () => {
      step++
      if (turn % 3 !== 0 && step === 1) return { x: 0, y: aim, pass: true }
      const p = h.game.player
      const attack = h.game.ball.owner === p
      return {
        x: 0,
        y: p.charge >= 0.7 ? (p.id === 0 ? -1 : -aim) : 0,
        shoot: attack && p.charge < 0.7,
        release: attack && p.charge >= 0.7
      }
    }
    const begin = performance.now()
    h.renderer.paint = (g, dt, events, ...args) => {
      paint(g, dt, events, ...args)
      if (dt === 0) return
      const now = performance.now()
      if (now - begin < 5000) return
      if (last) times.push(now - last)
      else first = now
      last = now
      for (const e of events) if (Object.hasOwn(counts, e.name)) counts[e.name]++
    }
    await new Promise((resolve) => {
      function check() {
        if (first && last - first >= 30000) return resolve()
        if (step > 368) reset()
        requestAnimationFrame(check)
      }
      requestAnimationFrame(check)
    })
    times.sort((a, b) => a - b)
    const q = (p) => Math.round(times[Math.ceil(p * times.length) - 1] * 100) / 100
    return {
      warmupMs: first - begin,
      durationMs: last - first,
      frames: times.length,
      fps: Math.round((100000 * times.length) / (last - first)) / 100,
      medianMs: q(0.5),
      p95Ms: q(0.95),
      maxMs: q(1),
      counts
    }
  })
  console.log(report)
  for (const skill of ['Cyclone', 'Skyfall', 'Breaker']) assert.ok(report.counts[skill])
  await save('finishes', { ...info, ...report })
})
