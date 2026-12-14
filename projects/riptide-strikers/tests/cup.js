import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { browserRun, save } from './harness.js'

await browserRun(async (p, info) => {
  const report = { ...info, tasks: [], rounds: [] }
  const pass = (label) => {
    console.log('PASS', label)
    report.tasks.push(label)
  }
  const press = (key) => p.keyboard.press(key)
  const click = (act) =>
    p
      .locator('button[data-act="' + act + '"]:visible')
      .first()
      .click()
  const snap = (name) => p.screenshot({ path: 'evidence/' + name + '.png' })
  const state = () =>
    p.evaluate(() => {
      const g = gameTest.game
      return [g.venue, g.cup, g.exhibition, g.score, g.remaining]
    })
  const advance = (n) => p.evaluate((n) => gameTest.advance(n, null, 2), n)
  const seed = (n) =>
    p.evaluate((s) => {
      Date.now = () => s
    }, n)
  const run = async (stadium, n) => {
    const result = await p.evaluate(async () => {
      const h = gameTest,
        { decide } = await import('/src/ai.js')
      h.advance(
        43200,
        (g) => (g.phase === 'play' && g.chasers ? decide(g, g.player) : { x: 0, y: 0 }),
        64
      )
      const g = h.game
      return {
        venue: g.venue,
        cup: g.cup,
        phase: g.phase,
        score: g.score,
        time: g.time,
        clips: h.clips.length,
        flights: g.stats.flights,
        rails: g.stats.rails
      }
    })
    assert.equal(result.venue, stadium)
    assert.equal(result.cup, true)
    assert.equal(result.phase, 'result')
    assert.ok(result.time >= 89.99)
    assert.equal(result.clips, Math.min(16, result.score[0] + result.score[1]))
    report.rounds.push({ ...result, seed: n })
    return result.score[0] > result.score[1]
  }
  await p.evaluate(() => gameTest.freeze(true))
  await click('cup')
  await p.waitForFunction(() => document.querySelector('#dialog img')?.naturalWidth > 0)
  await p.waitForTimeout(280)
  await snap('cup')
  await press('ArrowRight')
  await seed(7)
  await press('Enter')
  await p.waitForFunction(() => gameTest.game?.venue === 1)
  assert.deepEqual(await state(), [1, false, true, [0, 0], 90])
  await p.keyboard.down('Shift')
  await p.keyboard.down('k')
  await advance(83)
  await snap('bank-aim')
  await advance(4)
  await p.keyboard.down('ArrowUp')
  await p.keyboard.up('k')
  await p.keyboard.up('Shift')
  await p.keyboard.up('ArrowUp')
  await advance(48)
  assert.equal(await p.evaluate(() => gameTest.game.ball.kind), 'Fire bank')
  await snap('fire-bank')
  await advance(77)
  assert.deepEqual((await state())[3], [1, 0])
  await snap('pier-goal')
  await press('r')
  await p.evaluate(() => gameTest.film.seek(1.06))
  await snap('pier-replay')
  await press('Escape')
  await press('Enter')
  await advance(1)
  assert.equal(await p.evaluate(() => gameTest.game.phase), 'ready')
  pass('Keyboard exhibition bank, charged rail, goal, arena replay and celebration skip')
  await press('Escape')
  await click('restart')
  assert.deepEqual(await state(), [1, false, true, [0, 0], 90])
  await press('Escape')
  await click('title')
  await click('cup')
  await click('stop2')
  await click('race')
  await p.keyboard.down('Shift')
  await press('k')
  await p.keyboard.up('Shift')
  await advance(69)
  assert.ok(await p.evaluate(() => gameTest.game.ball.z > 165))
  await snap('skyway')
  await advance(43)
  assert.equal(await p.evaluate(() => gameTest.game.ball.ride?.w.team), 1)
  await snap('skyway-steal')
  pass('Neon Bay flight enters an opposing wake on landing')
  await press('Escape')
  await click('title')
  await press('m')
  await click('cup')
  for (const [width, height] of [
    [1024, 768],
    [1280, 720],
    [1920, 1080],
    [1440, 900],
    [1366, 768]
  ]) {
    await p.setViewportSize({ width, height })
    const ok = await p.evaluate(() =>
      [...document.querySelectorAll('#dialog button')].every((b) => {
        const r = b.getBoundingClientRect()
        return r.top > 0 && r.left > 0 && r.right <= innerWidth && r.bottom <= innerHeight
      })
    )
    assert.ok(ok, width + ' x ' + height)
  }
  pass('Tour controls fit all five desktop sizes')
  await seed(1)
  await click('race')
  assert.ok(await run(0, 1))
  await click('continue')
  assert.ok(await p.locator('[data-act=stop1][aria-pressed=true]').count())
  await p.reload()
  await p.waitForFunction(() => window.gameTest)
  await p.evaluate(() => gameTest.freeze(true))
  await click('cup')
  assert.ok(await p.locator('[data-act=stop1][aria-pressed=true]').count())
  pass('Opener completed and next round selected across reload')
  await seed(1)
  await click('race')
  assert.equal(await run(1, 1), false)
  await seed(6)
  await click('rematch')
  assert.deepEqual(await state(), [1, true, false, [0, 0], 90])
  assert.ok(await run(1, 6))
  pass('Sunset Pier defeat, checkpoint and successful retry')
  await click('continue')
  await seed(1)
  await click('race')
  assert.ok(await run(2, 1))
  assert.ok(await p.locator('.champion').count())
  await p.waitForFunction(() => document.querySelector('.champion img')?.naturalWidth > 0)
  await snap('champions')
  await click('replay')
  await press('ArrowDown')
  await press('Escape')
  await click('cup')
  assert.equal(await p.locator('.records').innerText(), '1 TITLE')
  await p.waitForTimeout(200)
  await snap('cup-complete')
  await click('race')
  assert.deepEqual(await state(), [0, true, false, [0, 0], 90])
  pass('Full final, trophy, replay, single title count and second cup')
  const file = new URL('/standalone.html', p.url())
  await p.route('**/*', (r) =>
    r.request().url() === file.href
      ? r.fulfill({ path: resolve('dist/Riptide-Strikers.html'), contentType: 'text/html' })
      : r.abort()
  )
  await p.goto(file.href)
  await click('cup')
  await p.waitForFunction(() => document.querySelector('#dialog img').naturalWidth > 0)
  await click('stop2')
  await click('race')
  await p.waitForSelector('#pitch:not([hidden])')
  await p.keyboard.down('Shift')
  await press('k')
  await p.keyboard.up('Shift')
  await p.waitForTimeout(500)
  await press('Escape')
  assert.equal(await p.locator('#heading').innerText(), 'PAUSED')
  pass('Standalone trophy, tour and playable night arena with external requests disabled')
  await save('cup', report)
})
