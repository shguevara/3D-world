// A repeatable end-to-end frame test. One synchronous pixel read fences each timed frame.
// Set CHROME to select a system browser, TEST_URL to point to a running copy.
const { chromium } = require('playwright');
async function run() {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
    args: ['--enable-unsafe-swiftshader', '--enable-precise-memory-info'],
  });
  const errors = [];
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    await p.goto((process.env.TEST_URL || 'http://127.0.0.1:3000/') + '?test');
    console.log('Browser', b.version());
    console.log(
      await p.evaluate(() => {
        const gl = engine.gl,
          ext = gl.getExtension('WEBGL_debug_renderer_info');
        for (let i = 1; i < 5; i++) engine.upload(i, packedArchitecture(i));
        window.testReadback = new Uint8Array(4);
        return {
          renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
          threads: navigator.hardwareConcurrency,
          geometry: engine.geometries.size,
          samples: engine.samples,
        };
      }),
    );
    for (const [name, id, quality, count] of [
      ['Choir', '0', 'Balanced', 10],
      ['Choir', '0', 'Low', 32],
      ['Primordial', '1', 'Low', 32],
      ['Crystal', '2', 'Low', 32],
      ['Cosmic', '3', 'Low', 32],
      ['Organ', '4', 'Low', 32],
      ['Morph', '0', 'Low', 32],
    ]) {
      const row = await p.evaluate(
        async ({ name, id, quality, count }) => {
          engine.quality = quality;
          const gl = engine.gl;
          function drawFrame(n) {
            const t = 123 + n / 10;
            const f = [{ ...resonance(id, t), w: 1 }];
            if (name === 'Morph') {
              const weight = smooth(0, 20, 8 + n / 10);
              f[0].w = 1 - weight;
              f.push({ ...resonance(3, t), w: weight });
            }
            engine.render(home(), f);
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, window.testReadback);
          }
          const wait = () => new Promise((resolve) => requestAnimationFrame(resolve));
          for (let n = 0; n < 3; n++) {
            await wait();
            drawFrame(n);
          }
          let start = performance.now(),
            times = [];
          for (let n = 0; n < count; n++) {
            await wait();
            drawFrame(n);
            const end = performance.now();
            times.push(end - start);
            start = end;
          }
          times.sort((a, b) => a - b);
          const ms = times.reduce((a, b) => a + b, 0) / count;
          const p = (q) => times[Math.ceil(q * count) - 1];
          return {
            name,
            quality,
            count,
            w: world.width,
            h: world.height,
            ms,
            fps: 1000 / ms,
            median: p(0.5),
            p95: p(0.95),
            GL: gl.getError(),
            heap: performance.memory?.usedJSHeapSize,
          };
        },
        { name, id: Number(id), quality, count },
      );
      console.log(JSON.stringify(row));
    }
    console.log(
      'Resource check',
      await p.evaluate(async () => {
        const gl = engine.gl,
          base = [...engine.geometries.values()],
          programs = engine.programs.slice(),
          targets = engine.textures.slice();
        const j = new Journey();
        j.auto = true;
        let switches = 0;
        for (let i = 0; i < 90; i++) {
          const previous = j.target;
          j.advance(10);
          if (j.target !== previous) switches++;
          engine.render(home(), j.fields());
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, window.testReadback);
        }
        return {
          switches,
          geometry: base.every(
            (g, i) => g === engine.geometries.get(i) && gl.isBuffer(g.buffer) && gl.isBuffer(g.ib),
          ),
          count: engine.geometries.size,
          programs: programs.every((s, i) => s === engine.programs[i]),
          targets: targets.every((t, i) => t === engine.textures[i]),
          GL: gl.getError(),
          heap: performance.memory?.usedJSHeapSize,
        };
      }),
    );
    console.log('Errors', errors);
  } finally {
    await b.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
