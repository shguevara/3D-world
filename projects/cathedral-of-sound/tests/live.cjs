// Wall-clock cadence in the real playback loop with audio, the HUD and Auto enabled.
const { chromium } = require('playwright');
async function run() {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
    args: ['--enable-unsafe-swiftshader'],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    p.on('pageerror', console.error);
    await p.goto(process.env.TEST_URL || 'http://127.0.0.1:3000/');
    await p.click('#audio');
    await p.waitForFunction("engine.geometries.size===5 && instrument.ctx.state==='running'", undefined, {
      timeout: 90000,
    });
    const result = await p.evaluate(async () => {
      const wait = () => new Promise((resolve) => requestAnimationFrame(resolve));
      journey.seek(121);
      for (let n = 0; n < 5; n++) await wait();
      let prev = await wait(),
        intervals = [];
      for (let n = 0; n < 60; n++) {
        const now = await wait();
        intervals.push(now - prev);
        prev = now;
      }
      intervals.sort((a, b) => a - b);
      const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length;
      return {
        quality: engine.quality,
        mode: journey.target,
        phase: journey.fields()[0].phase,
        width: world.width,
        height: world.height,
        rmsFrameMs: Math.sqrt(intervals.reduce((s, x) => s + x * x, 0) / 60),
        mean,
        median: intervals[29],
        p95: intervals[56],
        fps: 1000 / mean,
        audio: instrument.ctx.state,
        gl: engine.gl.getError(),
      };
    });
    console.log(JSON.stringify(result));
  } finally {
    await b.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
