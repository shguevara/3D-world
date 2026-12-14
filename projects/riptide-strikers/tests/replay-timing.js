import { browserRun, save } from './harness.js'
await browserRun(async (page, info) => {
  await page.evaluate(() => gameTest.freeze(true))
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => gameTest.game)
  await page.evaluate(() => {
    gameTest.reset(80)
    gameTest.advance(
      190,
      (g, i) => ({ x: 0, y: i === 85 ? -1 : 0, shoot: i < 85, release: i === 85 }),
      2
    )
  })
  await page.keyboard.press('r')
  const result = await page.evaluate(async () => {
    const r = gameTest.film,
      begin = performance.now(),
      frames = []
    let start = 0,
      last = 0,
      changes = 0
    await new Promise((done) => {
      function run() {
        const now = performance.now()
        if (!r.playing) {
          r.action('camera')
          r.action('play')
          changes++
        }
        if (now - begin > 5000) {
          if (last) frames.push(now - last)
          else start = now
          last = now
        }
        if (last - start >= 30000) done()
        else requestAnimationFrame(run)
      }
      requestAnimationFrame(run)
    })
    frames.sort((a, b) => a - b)
    const q = (p) => Math.round(frames[Math.ceil(frames.length * p) - 1] * 100) / 100
    return {
      warmupMs: start - begin,
      durationMs: last - start,
      frames: frames.length,
      changes,
      fps: Math.round((100000 * frames.length) / (last - start)) / 100,
      medianMs: q(0.5),
      p95Ms: q(0.95),
      maxMs: q(1)
    }
  })
  console.log(result)
  await save('replay-timing', { ...info, ...result })
})
