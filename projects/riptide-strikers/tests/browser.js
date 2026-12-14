import { browserRun, save } from './harness.js'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

await browserRun(async (page, info) => {
  const tasks = []
  const pass = (name) => {
    console.log('PASS', name)
    tasks.push(name)
  }
  const button = (act) => page.locator('button[data-act="' + act + '"]:visible').first()
  const click = (act) => button(act).click()
  const press = (k) => page.keyboard.press(k)
  const snap = (name) => page.screenshot({ path: 'evidence/' + name + '.png' })
  const state = () =>
    page.evaluate(() => {
      const h = gameTest,
        g = h.game,
        p = g?.player
      return {
        modal: h.modal,
        phase: g?.phase,
        remaining: g?.remaining,
        player: p?.id,
        held: g?.ball.owner?.id,
        score: g?.score,
        kind: g?.ball.kind,
        stun: p?.stun,
        x: p?.x,
        y: p?.y,
        riding: !!g?.ball.ride,
        charge: p?.charge,
        sound: h.audio.prefs.sound
      }
    })
  const advance = (n) => page.evaluate((n) => gameTest.advance(n, null, 2), n)
  const setup = (seed) => page.evaluate((seed) => gameTest.reset(seed), seed)
  await snap('title')
  await click('guide')
  assert.equal((await state()).modal, 'guide')
  await snap('guide')
  await press('Escape')
  await click('settings')
  await click('still')
  assert.ok(await page.locator('body.still').count())
  await click('still')
  await click('back')
  await press('m')
  assert.equal((await state()).sound, false)
  await click('sound')
  assert.equal((await state()).sound, true)
  pass('Guide, settings, reduced effects and mute')
  await page.evaluate(() => gameTest.freeze(true))
  await press('Enter')
  await page.waitForSelector('#pitch:not([hidden])')
  await snap('kickoff')
  assert.equal((await state()).phase, 'ready')
  const pre = await state()
  await page.keyboard.down('d')
  await advance(1)
  assert.ok((await state()).x > pre.x)
  await page.keyboard.up('d')
  await press('Escape')
  const paused = await state()
  await advance(50)
  assert.deepEqual(paused, await state())
  await click('guide')
  await click('back')
  assert.equal((await state()).modal, 'pause')
  await click('resume')
  await advance(3)
  assert.ok((await state()).remaining < paused.remaining)
  await click('pause')
  await click('restart')
  assert.deepEqual(await state(), pre)
  pass('Play, movement on first simulation tick, pause, guide, resume and restart')
  await page.keyboard.down('ArrowUp')
  await press('j')
  await advance(69)
  assert.equal((await state()).held, 1)
  await page.keyboard.up('ArrowUp')
  await page.keyboard.down('k')
  await advance(83)
  assert.ok((await state()).charge > 0.64)
  await page.keyboard.up('k')
  await advance(1)
  assert.equal((await state()).kind, 'Skyfall')
  await setup(1)
  await page.keyboard.down('ArrowDown')
  await page.keyboard.down('Shift')
  await press('j')
  await advance(1)
  assert.equal((await state()).kind, 'lob')
  await page.keyboard.up('Shift')
  await page.keyboard.up('ArrowDown')
  await advance(74)
  assert.equal((await state()).held, 2)
  await page.keyboard.down('k')
  await advance(88)
  await page.keyboard.up('k')
  await advance(1)
  assert.equal((await state()).kind, 'Breaker')
  await setup(1)
  await press('Space')
  await advance(6)
  assert.equal((await state()).riding, true)
  await page.keyboard.down('w')
  await advance(46)
  await page.keyboard.up('w')
  assert.ok((await state()).y < -70)
  await press('j')
  await advance(1)
  assert.notEqual((await state()).player, 0)
  pass('Keyboard ground pass, lob, receiver selection, two specials, wake, steer and switch')
  await setup(80)
  await page.keyboard.down('k')
  await advance(85)
  await snap('charge')
  await page.keyboard.down('ArrowUp')
  await page.keyboard.up('k')
  await advance(1)
  await page.keyboard.up('ArrowUp')
  assert.equal((await state()).kind, 'Cyclone')
  await advance(36)
  await snap('cyclone')
  await advance(60)
  assert.equal((await state()).phase, 'goal')
  assert.deepEqual((await state()).score, [1, 0])
  await snap('goal')
  pass('Perfect Cyclone scores through live keyboard input')
  assert.equal(await page.evaluate(() => gameTest.audio.ctx.state), 'running')
  pass('Web Audio running after user gesture')
  // Muted while progressing faster than real time, avoiding queued audio bursts.
  await press('m')
  const matches = []
  for (const seed of [1, 8, 3]) {
    if (seed > 1) {
      await click('rematch')
      assert.deepEqual((await state()).score, [0, 0])
      assert.equal((await state()).remaining, 90)
    }
    await setup(seed)
    const round = await page.evaluate(async () => {
      const { decide } = await import('/src/ai.js')
      gameTest.advance(
        34000,
        (g) => (g.phase === 'play' && g.chasers ? decide(g, g.player) : { x: 0, y: 0 }),
        48
      )
      const g = gameTest.game
      return { phase: g.phase, score: g.score, time: g.time, extra: g.extra }
    })
    assert.equal(round.phase, 'result')
    assert.equal((await state()).modal, 'results')
    assert.notEqual(round.score[0], round.score[1])
    matches.push({ seed, ...round })
    if (seed === 1) await snap('results')
  }
  pass('Three accelerated complete matches and rematches through results')
  await click('rematch')
  await page.evaluate(async () => {
    const { decide } = await import('/src/ai.js')
    const h = gameTest
    h.reset(1)
    const play = (g) => (g.phase === 'play' && g.chasers ? decide(g, g.player) : { x: 0, y: 0 })
    h.advance(1320, play, 4)
  })
  await snap('gameplay')
  for (const [seed, tick, name] of [
    [8, 2376, 'surge'],
    [7, 4877, 'relay']
  ]) {
    const caption = await page.evaluate(
      async ([seed, tick]) => {
        const { decide } = await import('/src/ai.js')
        const h = gameTest
        h.reset(seed)
        const play = (g) => (g.phase === 'play' && g.chasers ? decide(g, g.player) : { x: 0, y: 0 })
        h.advance(tick - 120, play, 48)
        h.advance(120, play, 2)
        return h.renderer.fx.caption?.label
      },
      [seed, tick]
    )
    assert.match(caption, name === 'relay' ? /RELAY/ : /TIDAL BLAST/)
    await snap(name)
  }
  pass('Live surge boost and two-wake relay from unmodified seeded play')
  await page.evaluate(() => {
    const input = gameTest.input
    const gamepad = {
      axes: [0.73, 0],
      buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: i === 1 }))
    }
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [gamepad] })
    gameTest.reset(1)
    input.prev = []
    input.poll(true, () => {})
    gameTest.advance(3)
    delete navigator.getGamepads
  })
  assert.ok((await state()).riding)
  pass('Simulated standard gamepad stick and B button')
  await press('Escape')
  await click('title')
  assert.equal(await page.locator('#homeScreen').isVisible(), true)
  await press('m')
  for (const [width, height] of [
    [1024, 768],
    [1280, 720],
    [1920, 1080],
    [1440, 900]
  ]) {
    await page.setViewportSize({ width, height })
    for (const act of ['play', 'practice', 'guide', 'settings', 'sound', 'full']) {
      const b = await button(act).boundingBox()
      assert.ok(b && b.x >= 0 && b.y >= 0 && b.x + b.width <= width && b.y + b.height <= height)
    }
    await click('guide')
    assert.ok(await page.evaluate(() => dialog.scrollWidth <= dialog.clientWidth + 1))
    await press('Escape')
  }
  pass('Desktop layout bounds checks at four viewport sizes')
  const file = new URL('/standalone.html', page.url())
  await page.route('**/*', (route) =>
    route.request().url() === file.href
      ? route.fulfill({ path: resolve('dist/Riptide-Strikers.html'), contentType: 'text/html' })
      : route.abort()
  )
  await page.goto(file.href)
  await page.click('[data-act=play]')
  await page.waitForSelector('#pitch:not([hidden])')
  await page.keyboard.down('d')
  await page.waitForTimeout(200)
  await page.keyboard.up('d')
  await press('Escape')
  assert.equal(await page.locator('#heading').innerText(), 'PAUSED')
  await click('resume')
  pass('Standalone HTML over HTTP opens, plays, pauses and resumes with other requests blocked')
  await save('browser', { ...info, tasks, matches })
})
