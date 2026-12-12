// Compare the final Web Audio signal and WebGL pixels with a single entry
// suppressed. Both runs retain the choir bed, the other notes and the room.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const url = process.env.TEST_URL || 'http://127.0.0.1:3000/';
async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
    args: ['--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 800, height: 480 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(url + '?test');
    const results = await page.evaluate(async () => {
      engine.quality = 'Low';
      const sr = 48000,
        start = 0.405,
        fps = 60;
      const markers = [56.75, 60.5, 64.25, 69.875, 77.375, 82.0625, 58.625, 98];
      async function sound(i, silence, cam, jumping = false) {
        const ctx = new OfflineAudioContext(2, sr, sr),
          synth = new Instrument(ctx);
        synth.volume(0.57);
        if (jumping) {
          // The first attack at 300 ms must be cancelled when scrubbing starts.
          // Release at 400 ms into an entirely different bar, due at 700 ms.
          synth.update([{ ...resonance(0, 56.45), w: 1 }], cam, 0);
          synth.update([{ ...resonance(0, 56.57), w: 1 }], cam, 0.12, true);
          synth.update([{ ...resonance(0, 71.45), w: 1 }], cam, 0.4);
        } else {
          // No control updates between 80 ms before and 235 ms after the attack.
          for (const at of [0, 0.08, 0.11, 0.22, 0.325, 0.64, 0.72, 0.8]) {
            synth.update([{ ...resonance(0, markers[i] - start + at), w: 1 }], cam, at);
          }
        }
        if (silence) {
          const gain = synth.banks.get(0).ranks[i].accent.gain;
          gain.cancelScheduledValues(0);
          gain.value = 0;
        }
        const buf = await ctx.startRendering();
        return [buf.getChannelData(0), buf.getChannelData(1)];
      }
      function pixels(f, cam) {
        engine.render(cam, [f]);
        const gl = engine.gl,
          w = world.width,
          h = world.height;
        const data = new Uint8Array(w * h * 4);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data);
        return data;
      }
      function difference(i, t, cam) {
        const f = { ...resonance(0, t), w: 1 };
        const enabled = pixels(f, cam);
        f.notes[i * 4 + 1] = f.notes[i * 4 + 2] = 0;
        const control = pixels(f, cam);
        const w = world.width,
          h = world.height;
        let sum = 0,
          count = 0,
          weighted = 0;
        // Centre a 3D column in the camera, omit the water below it.
        for (let y = Math.floor(0.35 * h); y < h; y++)
          for (let x = Math.floor(0.33 * w); x < 0.67 * w; x++) {
            let p = 4 * (y * w + x);
            const d =
              Math.abs(enabled[p] - control[p]) +
              Math.abs(enabled[p + 1] - control[p + 1]) +
              Math.abs(enabled[p + 2] - control[p + 2]);
            if (d > 12) {
              count++;
              sum += d;
              weighted += d * y;
            }
          }
        return { count, y: weighted / (sum || 1) };
      }
      const rows = [];
      for (const [i, marker] of markers.entries()) {
        const bay = bays.findIndex((_, j) => j >= 2 && [-1, 1].some((s) => pillarVoice(j, s) === i));
        const side = pillarVoice(bay, 1) === i ? 1 : -1;
        const cam = { ...home(), z: bays[bay] + 34, yaw: side * Math.atan2(32, 34), pitch: 0.17 };
        const a = await sound(i, false, cam),
          b = await sound(i, true, cam);
        let first = -1,
          peak = 0;
        for (let k = 0; k < sr; k++) {
          const diff = Math.max(...a.map((c, j) => Math.abs(c[k] - b[j][k])));
          if (first === -1 && diff > 1e-6) first = k;
          peak = Math.max(peak, diff);
        }
        // Change the alignment of the two adjacent 60 Hz frames per voice.
        const frameDelay = (i * 2 + 2) / 1000;
        const before = difference(i, marker + frameDelay - 1 / fps, cam);
        const after = difference(i, marker + frameDelay, cam);
        const higher = difference(i, marker + 0.25, cam);
        rows.push({
          i,
          marker,
          first,
          peak,
          prior: before.count,
          lit: after.count,
          rise: higher.y - after.y,
          deltaMs: 1000 * (start + frameDelay - first / sr),
        });
      }
      const jumped = await sound(0, false, home(), true);
      const control = await sound(0, true, home(), true);
      const resumed = jumped[0].findIndex(
        (x, k) => Math.abs(x - control[0][k]) > 1e-6 || Math.abs(jumped[1][k] - control[1][k]) > 1e-6,
      );
      return { rows, gl: engine.gl.getError(), resumed };
    });
    console.table(results.rows);
    console.log('First sample after seeking', results.resumed, 'expected at 33600');
    assert.ok(results.resumed >= 33600 && results.resumed < 33648, 'a stale attack survived seeking');
    assert.equal(results.gl, 0);
    assert.deepEqual(errors, []);
    for (const row of results.rows) {
      assert.ok(row.first >= 19440 && row.first < 19440 + 48, 'wrong audio onset');
      assert.ok(row.peak > 0.004, 'no audible contribution');
      assert.equal(row.prior, 0, 'light preceded the attack');
      assert.ok(row.lit > 12, 'missing light');
      assert.ok(row.rise > 10, 'the energy did not rise');
      assert.ok(Math.abs(row.deltaMs) <= 1000 / 60);
    }
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
