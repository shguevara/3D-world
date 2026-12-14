import { chromium } from 'playwright-core'
import { serve } from '../server.js'
import { once } from 'node:events'
import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
export async function revision() {
  const hash = createHash('sha256')
  for (const folder of ['src', 'assets', '.']) {
    const files =
      folder === '.'
        ? ['index.html', 'style.css', 'server.js', 'build.js', 'package.json', 'package-lock.json']
        : (await readdir(folder)).sort()
    for (const f of files) hash.update(join(folder, f)).update(await readFile(join(folder, f)))
  }
  return hash.digest('hex')
}
export async function save(file, data) {
  await writeFile('evidence/' + file + '.json', JSON.stringify(data, null, 2) + '\n')
}
export const view = { width: 1366, height: 768 }
export async function browserRun(fn) {
  const server = serve(0, '127.0.0.1')
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + server.address().port + '/?test=1'
  const errors = []
  let browser
  try {
    browser = await chromium.launch({
      executablePath: process.env.CHROME || '/usr/bin/chromium',
      args: ['--no-sandbox']
    })
    const page = await browser.newPage({ viewport: view, deviceScaleFactor: 1 })
    page.on('pageerror', (err) => errors.push(err.stack))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    page.on('requestfailed', (req) =>
      errors.push(req.url().slice(0, 96) + ': ' + req.failure()?.errorText)
    )
    await page.goto(base)
    await page.waitForFunction(() => window.gameTest != null)
    await page.evaluate(() => document.fonts.ready)
    const info = {
      revision: await revision(),
      date: new Date().toISOString(),
      browser: browser.version(),
      view,
      dpr: await page.evaluate(() => devicePixelRatio),
      errors
    }
    await fn(page, info)
    if (errors.length) throw Error(errors.join('; '))
  } finally {
    await browser?.close()
    server.close()
  }
}
