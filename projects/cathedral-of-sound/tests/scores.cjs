const { chromium } = require('playwright'),
  fs = require('fs');
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
    args: ['--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
    page.on('pageerror', console.error);
    await page.goto((process.env.TEST_URL || 'http://127.0.0.1:3000/') + '?test');
    fs.mkdirSync('work', { recursive: true });
    const ids = process.argv.slice(2).map(Number);
    for (let id of ids) {
      const { data, results } = await page.evaluate(async (id) => {
        const duration = 180,
          sr = 32000,
          c = new OfflineAudioContext(2, sr * duration, sr),
          instrument = new Instrument(c);
        instrument.volume(0.57);
        for (let j = 0; j < duration * 20; j++) {
          const t = j / 20;
          instrument.update([{ ...resonance(id, t), w: 1 }], home(), t);
        }
        const buf = await c.startRendering(),
          channels = [buf.getChannelData(0), buf.getChannelData(1)],
          pcm = new Int16Array(buf.length * 2);
        let results = [];
        const db = (x) => (20 * Math.log10(x)).toFixed(1);
        for (let j = 0; j < duration; j += 15) {
          let peak = 0,
            power = 0;
          for (let k = j * sr; k < (j + 15) * sr; k++)
            for (let i = 0; i < 2; i++) {
              const f = channels[i][k];
              peak = Math.max(peak, Math.abs(f));
              power += f * f;
              pcm[k * 2 + i] = Math.round(f * 32767);
            }
          results.push([j, db(peak), db(Math.sqrt(power / 30 / sr))]);
        }
        let data = [],
          b = new Uint8Array(pcm.buffer);
        for (let i = 0; i < b.length; i += 30000)
          data.push(btoa(String.fromCharCode(...b.subarray(i, i + 30000))));
        return { data, results };
      }, id);
      console.log(id, results);
      fs.writeFileSync('work/score' + id + '.pcm', Buffer.from(data.join(''), 'base64'));
    }
  } finally {
    await browser.close();
  }
})();
