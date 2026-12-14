import { browserRun, save } from './harness.js'
import assert from 'node:assert/strict'

export async function measure(arenas = false) {
  await browserRun(async (page, info) => {
    await page.click('[data-act=play]')
    await page.waitForFunction(() => gameTest.game)
    const report = { ...info }
    for (const [venue, stress, name] of arenas
      ? [
          [1, false, 'pier'],
          [2, false, 'neon']
        ]
      : [
          [0, false, 'normal'],
          [0, true, 'stress']
        ]) {
      const data = await page.evaluate(
        async ([stress, venue]) => {
          const { decide } = await import('/src/ai.js')
          const { carve, extend } = await import('/src/tide.js')
          const h = window.gameTest,
            renderer = h.renderer
          const original = renderer.paint
          h.reset(venue ? 1 : 98342, venue, !!venue)
          const g = h.game
          const input = h.input.consume
          h.input.consume = () =>
            g.phase === 'play' && g.chasers ? decide(g, g.player) : { x: 0, y: 0 }
          const intervals = [],
            cpu = []
          let last = 0,
            first = 0,
            renderStart = 0,
            previousBurst = -1,
            lastWake = -1,
            frames = 0,
            wakes = 0,
            goals = 0,
            skills = 0,
            rides = 0,
            rails = 0,
            flights = 0,
            surgeFrames = 0,
            maxParticles = 0
          const begin = performance.now()
          renderer.paint = function (g, dt, events, ...args) {
            renderStart = performance.now()
            if (stress && g.phase === 'play') {
              // Extra unspent routes share the actual capture and expiration rules.
              if (g.time - lastWake > 0.58) {
                lastWake = g.time
                const id = (++wakes % 2) * 4
                const p = {
                  x: -500 + ((wakes * 197) % 950),
                  y: -305 + ((wakes * 107) % 550),
                  team: id >> 2,
                  id,
                  sx: 1,
                  sy: 0
                }
                const w = carve(p, ++g.wid)
                for (let k = 0; k < 25; k++) {
                  p.x += 6
                  p.y += Math.sin(k * 0.12) * 4
                  extend(w, p)
                }
                w.drawing = false
                g.wakes.push(w)
              }
              if (g.time - previousBurst > 0.097) {
                previousBurst = g.time
                this.fx.event({ name: 'crash', x: g.ball.x, y: g.ball.y, z: 0, team: 0 }, false)
              }
            }
            original.call(this, g, dt, events, ...args)
            const end = performance.now()
            if (end - begin > 5000) {
              if (last) {
                intervals.push(end - last)
                cpu.push(end - renderStart)
                if (g.tide.active) surgeFrames++
                maxParticles = Math.max(this.fx.parts.length, maxParticles)
                for (const e of events) {
                  if (e.name === 'goal') goals++
                  if (e.name === 'ride') rides++
                  if (e.name === 'fireBank') rails++
                  if (e.name === 'lift') flights++
                  if (['Cyclone', 'Skyfall', 'Breaker'].includes(e.name)) skills++
                }
              } else first = end
              last = end
            }
          }
          await new Promise((resolve) => {
            function check() {
              if (first && last - first >= 30000) resolve()
              else requestAnimationFrame(check)
            }
            requestAnimationFrame(check)
          })
          renderer.paint = original
          h.input.consume = input
          const quant = (a, p) => a.slice().sort((a, b) => a - b)[Math.ceil(a.length * p) - 1]
          const round = (x) => Math.round(x * 100) / 100
          const ops = {}
          // Count API calls on one separate frame, outside the timed sample.
          for (const m of ['drawImage', 'stroke', 'fill', 'fillText', 'strokeText', 'fillRect']) {
            const c = renderer.c,
              method = c[m]
            ops[m] = 0
            c[m] = function (...v) {
              ops[m]++
              return method.apply(this, v)
            }
          }
          original.call(renderer, g, 0, [], false, false)
          for (const m in ops) delete renderer.c[m]
          return {
            warmupMs: round(first - begin),
            durationMs: round(last - first),
            frames: intervals.length,
            fps: round((intervals.length * 1000) / (last - first)),
            medianMs: round(quant(intervals, 0.5)),
            p95Ms: round(quant(intervals, 0.95)),
            maxMs: round(Math.max(...intervals)),
            over25ms: intervals.filter((t) => t > 25).length,
            paintMedianMs: round(quant(cpu, 0.5)),
            paintP95Ms: round(quant(cpu, 0.95)),
            surgeFrames,
            maxParticles,
            goals,
            skills,
            rides,
            ...(venue ? { rails, flights } : {}),
            extraWakesIncludingWarmup: wakes,
            canvasCallsExtraFrame: ops,
            audio: h.audio.ctx?.state
          }
        },
        [stress, venue]
      )
      assert.ok(data.frames > 0 && data.durationMs >= 30000)
      console.log(name, data)
      report[name] = data
      await save(arenas ? 'arenas' : 'frames', report)
    }
  })
}
if (import.meta.main) await measure()
