import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { existsSync, readFileSync } from 'node:fs'
import { once } from 'node:events'
import assert from 'node:assert/strict'

export async function fixture(run) {
  const bundle = readFileSync('The-Journey-of-a-Tick.html')
  const server = createServer((req, res) => {
    if (!req.url.startsWith('/?qa')) return res.writeHead(404).end()
    res.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8' }).end(bundle)
  }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  let browser
  try {
    const args = ['--enable-unsafe-swiftshader']
    const executablePath =
      process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
    browser = await chromium.launch({ executablePath, args })
    const errors = []
    async function open(options = {}, block = false) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 810 }, ...options })
      const page = await ctx.newPage()
      page.setDefaultTimeout(45000)
      page.on('pageerror', (e) => errors.push(String(e)))
      page.on('console', (msg) => {
        if (msg.type() === 'error' && !block) errors.push(msg.text())
      })
      if (block)
        await page.addInitScript(() => {
          const get = HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext = function (type, ...args) {
            return type.startsWith('webgl') ? null : get.call(this, type, ...args)
          }
        })
      await page.goto('http://127.0.0.1:' + server.address().port + '/?qa', { waitUntil: 'load' })
      await page.waitForFunction(() => !!window.qa)
      await page.evaluate(() => document.fonts.ready)
      return page
    }
    await run(open, browser)
    assert.deepEqual(errors, [])
    console.log('No unexpected runtime or console errors.')
  } finally {
    await browser?.close()
    server.close()
  }
}
