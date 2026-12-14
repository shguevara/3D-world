import { browserRun, save } from './harness.js'
import assert from 'node:assert/strict'

await browserRun(async (page, info) => {
  await page.click('[data-act=play]')
  await page.waitForFunction(() => gameTest.game)
  await page.evaluate(() => {
    const h = gameTest
    const key = h.input.key.bind(h.input)
    const consume = h.input.consume.bind(h.input)
    const paint = h.renderer.paint.bind(h.renderer)
    const pending = []
    window.samples = []
    h.input.key = (code, down) => {
      const field = down
        ? { KeyJ: 'pass', Space: 'slide', KeyD: 'x' }[code]
        : code === 'KeyK'
          ? 'release'
          : null
      if (field) pending.push({ field, at: performance.now() })
      key(code, down)
    }
    h.input.consume = () => {
      const cmd = consume()
      const now = performance.now()
      for (const item of pending) {
        if (!item.read && cmd[item.field]) item.read = now
      }
      return cmd
    }
    h.renderer.paint = (g, dt, events, ...rest) => {
      if (window.stress)
        h.renderer.fx.event({ name: 'crash', x: g.ball.x, y: g.ball.y, z: 0 }, false)
      paint(g, dt, events, ...rest)
      const now = performance.now()
      while (pending[0]?.read) {
        const item = pending.shift()
        window.samples.push({
          field: item.field,
          simulation: item.read - item.at,
          renderSubmit: now - item.at
        })
      }
    }
  })
  const report = { ...info }
  for (const stress of [false, true]) {
    await page.evaluate((value) => {
      window.samples = []
      window.stress = value
      gameTest.reset(37)
    }, stress)
    for (let i = 0; i < 8; i++)
      for (const code of ['d', 'j', 'k', 'Space']) {
        await page.keyboard.press(code, { delay: 48 })
        await page.waitForTimeout(28)
      }
    await page.waitForTimeout(90)
    const result = await page.evaluate(() => {
      const stats = (k) => {
        const values = window.samples.map((r) => r[k]).sort((a, b) => a - b)
        const q = (p) => Math.round(values[Math.ceil(values.length * p) - 1] * 100) / 100
        return { median: q(0.5), p95: q(0.95), max: q(1) }
      }
      return {
        count: window.samples.length,
        simulationMs: stats('simulation'),
        submitMs: stats('renderSubmit')
      }
    })
    assert.equal(result.count, 32)
    console.log(stress ? 'stress' : 'normal', result)
    report[stress ? 'stress' : 'normal'] = result
  }
  await save('input', report)
})
