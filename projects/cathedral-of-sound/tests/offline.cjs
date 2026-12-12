// Load the single page into an empty, offline document. No server or file origin required.
const { chromium } = require('playwright');
const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict');
async function run() {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
    args: ['--enable-unsafe-swiftshader'],
  });
  try {
    const ctx = await b.newContext({ offline: true, viewport: { width: 800, height: 500 } });
    const p = await ctx.newPage(),
      errors = [],
      requests = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('request', (r) => requests.push(r.url()));
    await p.setContent(fs.readFileSync(path.join(__dirname, '..', 'Cathedral-of-Sound.html'), 'utf8'), {
      timeout: 60000,
    });
    await p.waitForFunction('engine.geometries.size===5', undefined, { timeout: 90000 });
    await p.click('#audio');
    await p.keyboard.press('5');
    await p.keyboard.press('h');
    await p.waitForFunction('journey.weights[4]>.06', undefined, { timeout: 30000 });
    const result = await p.evaluate(() => ({
      audio: instrument.ctx.state,
      geometry: engine.geometries.size,
      weights: journey.weights,
      GL: engine.gl.getError(),
      on: !document.querySelector('#ui').inert,
    }));
    console.log({ result, errors, requests });
    assert.equal(result.GL, 0);
    assert.equal(result.audio, 'running');
    assert.ok(!result.on);
    assert.deepEqual(errors, []);
    assert.deepEqual(requests, []);
  } finally {
    await b.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
