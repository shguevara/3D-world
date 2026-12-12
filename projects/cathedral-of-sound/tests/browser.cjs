// Optional integration test. Start the static server first. Playwright is a test-only dependency.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const url = process.env.TEST_URL || 'http://127.0.0.1:3000/';
async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
    args: ['--enable-unsafe-swiftshader'],
  });
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 976, height: 610 } });
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('requestfailed', (r) => errors.push(r.url()));
    page.on('request', (r) => {
      if (new URL(r.url()).origin !== new URL(url).origin) errors.push(r.url());
    });
    const read = (s) => page.evaluate(s),
      press = (k) => page.keyboard.press(k);
    const click = (selector) => page.locator(selector).click();
    await page.goto(url);
    assert.equal(await read('journey.target'), 0);
    assert.equal(await read('!!instrument'), false);
    await click('#audio');
    await page.waitForFunction("soundOn && instrument.ctx.state==='running'");
    console.log('Audio activated by click', await read('instrument.ctx.sampleRate'));
    await click('#prefs');
    await click('#quality button:nth-child(2)');
    assert.equal(await read('engine.quality'), 'Low');
    await click('#reduced');
    assert.equal(await read('reduced'), true);
    await click('#reduced');
    await page.locator('#volume').focus();
    await press('ArrowLeft');
    assert.equal(await read('+volume.value'), 56);
    await click('#cinema');
    await page.waitForFunction('camera.z<97.9999');
    await page.keyboard.down('w');
    await page.waitForTimeout(640);
    await page.keyboard.up('w');
    assert.equal(await read('cinema'), false);
    assert.ok(await read('camera.z<97'));
    await press('r');
    await page.mouse.move(300, 300);
    await page.mouse.down();
    await page.mouse.move(420, 355, { steps: 3 });
    await page.mouse.up();
    assert.ok(await read('camera.yaw<-.1&&camera.pitch>.35'));
    await press('r');
    assert.equal(await read('JSON.stringify(camera)===JSON.stringify(home())'), true);
    await press('h');
    assert.equal(await read("document.querySelector('#ui').inert"), true);
    await press('h');
    await press('m');
    const mutedAt = await read('journey.times[0]');
    await page.waitForTimeout(520);
    assert.ok((await read('journey.times[0]')) > mutedAt);
    assert.equal(await read('soundOn'), false);
    await press('m');
    await page.waitForFunction('engine.geometries.size===5', undefined, { timeout: 90000 });
    console.log('All five fields loaded', await read('[engine.gl.getError(),world.width,world.height]'));
    await click('#fullscreen');
    const isFullscreen = await read('!!document.fullscreenElement');
    console.log('Fullscreen', isFullscreen);
    if (isFullscreen) await press('f');
    await click('#experiences');
    await click('#auto');
    assert.equal(await read('journey.auto'), true);
    await click('#pieces button:nth-child(2)');
    assert.equal(await read('journey.auto'), false);
    assert.equal(await read('journey.target'), 1);
    await page.keyboard.down('d');
    await page.waitForTimeout(1000);
    await page.keyboard.up('d');
    const x = await read('camera.x');
    assert.ok(x > 1);
    await press('3');
    await page.waitForTimeout(880);
    await page.evaluate(() => {
      window.addEventListener(
        'keydown',
        () => {
          window.morphStart = performance.now();
        },
        { once: true },
      );
    });
    await press('4');
    const start = await read('window.morphStart');
    const before = await read('journey.weights');
    console.log('Interrupted mix', before);
    assert.ok(before.filter((a) => a > 0).length >= 3);
    await page.waitForFunction(
      '!journey.morph && journey.target===3 && instrument.banks.size===1',
      undefined,
      { timeout: 36000 },
    );
    const time = (await read('performance.now()')) - start;
    console.log('Final morph in ms', time);
    assert.ok(time > 18000 && time < 24000);
    assert.equal(await read('instrument.banks.size'), 1);
    assert.ok((await read('camera.x')) >= x - 0.1);
    await page.locator('#seek').click({ position: { x: 155, y: 10 } });
    assert.equal(await read('journey.fields()[0].phase'), 3);
    await press('5');
    await page.waitForTimeout(750);
    await press('1');
    assert.equal(await read('journey.target'), 0);
    console.log('WebGL status', await read('engine.gl.getError()'), 'errors', errors);
    assert.deepEqual(errors, []);
    console.log('Interactive checks passed.');
  } finally {
    await browser.close();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
