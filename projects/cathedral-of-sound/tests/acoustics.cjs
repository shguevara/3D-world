// Playwright and Chromium are optional test tools. The synth is the runtime instrument.
const { chromium } = require('playwright'),
  fs = require('node:fs');
async function main() {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
    args: ['--enable-unsafe-swiftshader'],
  });
  try {
    const p = await b.newPage({ viewport: { width: 480, height: 270 } });
    p.on('pageerror', console.error);
    await p.goto((process.env.TEST_URL || 'http://127.0.0.1:3000/') + '?test');
    const data = await p.evaluate(async () => {
      const sr = 44100,
        duration = 44,
        cam = home();
      const render = async (duration, pose, offset = 88) => {
        const ctx = new OfflineAudioContext(2, sr * duration, sr),
          synth = new Instrument(ctx);
        synth.volume(0.57);
        for (let n = 0; n < duration * 25; n++) {
          const t = n / 25;
          synth.update([{ ...resonance(0, offset + t), w: 1 }], pose(t), t);
        }
        const buf = await ctx.startRendering();
        return [buf.getChannelData(0), buf.getChannelData(1)];
      };
      // The walk approaches a pillar, turns, returns to the nave and passes under the Crown.
      const samples = await render(duration, (t) => {
        let entry = smooth(0, 12, t),
          cross = smooth(18, 29, t),
          final = smooth(29, 44, t);
        return {
          ...cam,
          x: 28 * (entry - cross),
          z: 98 - 33 * entry - 29 * cross - 63 * final,
          yaw: Math.PI * (smooth(12, 16, t) - smooth(18, 23, t)),
        };
      });
      const checks = [];
      for (const [name, position] of [
        ['start', cam],
        ['at pillar', { ...cam, x: 28, z: 65 }],
        ['turned', { ...cam, x: 28, z: 65, yaw: Math.PI }],
        ['under crown', { ...cam, z: -27 }],
      ]) {
        const channels = await render(4, () => position, 122);
        const power = channels.map(
          (a) => 10 * Math.log10(a.slice(sr).reduce((s, x) => s + x * x, 0) / (sr * 3)),
        );
        const root = channels.map((a) => {
          let re = 0,
            im = 0;
          for (let i = sr; i < sr * 4; i++) {
            let phase = (i * TAU * 73.416) / sr;
            re += a[i] * Math.cos(phase);
            im += a[i] * Math.sin(phase);
          }
          return 20 * Math.log10((2 * Math.hypot(re, im)) / (sr * 3));
        });
        checks.push({ name, power, root });
      }
      const pcm = new Int16Array(sr * duration * 2);
      for (let n = 0; n < sr * duration; n++)
        for (let ch = 0; ch < 2; ch++) pcm[n * 2 + ch] = Math.round(samples[ch][n] * 32767);
      const raw = new Uint8Array(pcm.buffer);
      let chunks = [];
      for (let i = 0; i < raw.length; i += 30000)
        chunks.push(btoa(String.fromCharCode(...raw.subarray(i, i + 30000))));
      return { checks, chunks };
    });
    console.log(JSON.stringify(data.checks, null, 2));
    if (process.argv[2]) fs.writeFileSync(process.argv[2], Buffer.from(data.chunks.join(''), 'base64'));
  } finally {
    await b.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
