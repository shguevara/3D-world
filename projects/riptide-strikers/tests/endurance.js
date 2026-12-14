import { browserRun, save } from './harness.js'
import assert from 'node:assert/strict'

await browserRun(async (page, info) => {
  page.setDefaultTimeout(210000)
  await page.click('[data-act=play]')
  await page.waitForFunction(() => gameTest.game)
  // Run complete matches at real time via the regular frame clock and render
  // pipeline. Only substitute the controls that would come from a human.
  const rounds = []
  for (const seed of [1, 3]) {
    if (rounds.length) await page.click('[data-act=rematch]')
    await page.evaluate(async (seed) => {
      const { decide } = await import('/src/ai.js')
      const h = window.gameTest
      h.reset(seed)
      h.input.consume = () => {
        const g = h.game
        return g.phase === 'play' && g.chasers ? decide(g, g.player) : { x: 0, y: 0 }
      }
      window.began = performance.now()
    }, seed)
    await page.waitForSelector('#dialog [data-act=rematch]', { timeout: 240000 })
    const data = await page.evaluate(() => {
      const g = gameTest.game
      return {
        elapsedSec: (performance.now() - window.began) / 1000,
        clockSec: g.time,
        state: g.phase,
        score: g.score,
        stats: g.stats,
        title: document.querySelector('#heading').textContent,
        audio: gameTest.audio.ctx?.state
      }
    })
    assert.equal(data.state, 'result')
    assert.ok(data.clockSec >= 89.99)
    rounds.push({ seed, ...data })
    console.log(rounds.at(-1))
    await save('endurance', { ...info, rounds })
  }
  await page.click('[data-act=title]')
  assert.ok(await page.locator('#homeScreen').isVisible())
})
