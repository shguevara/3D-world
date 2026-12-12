import { fixture } from './fixture.mjs'
import { writeFileSync, readFileSync } from 'node:fs'
import { cpus, release } from 'node:os'
import { createHash } from 'node:crypto'
import { REVISION } from 'three'
await fixture(async (open, browser) => {
  const viewport = { width: 1280, height: 720 }
  const page = await open({ viewport, deviceScaleFactor: 1 })
  const result = {
    date: new Date().toISOString(),
    buildSha256: createHash('sha256').update(readFileSync('The-Journey-of-a-Tick.html')).digest('hex'),
    cpu: cpus()[0].model,
    os: process.platform,
    kernel: release(),
    browser: 'Chromium ' + browser.version(),
    three: REVISION,
    viewport,
    hardware: await page.evaluate(() => {
      const gl = qa.context(),
        ext = gl.getExtension('WEBGL_debug_renderer_info')
      const { width, height } = gl.canvas
      return {
        renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unavailable',
        api: gl.getParameter(gl.VERSION),
        width,
        height,
        dpr: devicePixelRatio,
        antialias: gl.getContextAttributes().antialias,
      }
    }),
    samples: [],
  }
  console.log(result)
  for (const [id, view] of [
    [0, 'Opening'],
    [3, 'Transmission'],
    [4, 'Escapement'],
  ]) {
    await page.locator('nav [data-chapter="' + id + '"]').click()
    await page.waitForTimeout(5100)
    const sample = await page.evaluate(async () => {
      const raf = () => new Promise(requestAnimationFrame)
      const quantile = (array, q) => array.slice().sort((a, b) => a - b)[Math.ceil(array.length * q) - 1]
      const intervals = [],
        triangles = [],
        calls = []
      await raf()
      const start = performance.now(),
        s = qa.snapshot()
      let last = start,
        previous = qa.info().frame
      while (last - start < 30000) {
        await raf()
        const now = performance.now()
        const info = qa.info()
        intervals.push(now - last)
        last = now
        if (info.frame !== previous) {
          calls.push(info.calls)
          triangles.push(info.triangles)
        }
        previous = info.frame
      }
      const elapsed = (last - start) / 1000
      return {
        elapsed,
        callbacks: intervals.length,
        callbacksPerSecond: intervals.length / elapsed,
        draws: calls.length,
        redrawsPerSecond: calls.length / elapsed,
        medianMs: quantile(intervals, 0.5),
        p95Ms: quantile(intervals, 0.95),
        maxMs: Math.max(...intervals),
        over100ms: intervals.filter((v) => v > 100).length,
        medianCalls: quantile(calls, 0.5),
        medianTriangles: quantile(triangles, 0.5),
        modelSeconds: qa.snapshot().t - s.t,
        releases: qa.snapshot().n - s.n,
      }
    })
    console.log(view, sample)
    result.samples.push({ view, ...sample })
  }
  writeFileSync('evidence/benchmark.json', JSON.stringify(result, null, 2) + '\n')
})
