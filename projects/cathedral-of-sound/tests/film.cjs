const { chromium } = require('playwright'),
  fs = require('fs');
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
    args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
    page.on('pageerror', (e) => console.log(e));
    await page.goto((process.env.TEST_URL || 'http://127.0.0.1:3000/') + '?test');
    await page.evaluate(() => {
      for (let i = 1; i < 5; i++) engine.upload(i, packedArchitecture(i));
      window.take = (i, t) => {
        const j = new Journey(),
          cam = home();
        const from = i === 6 ? 55.75 : i === 5 ? 99 : 122;
        j.times.fill(from);
        j.flow = from;
        if (i === 6) {
          // Stay between the first two sounding columns, then follow the ribs up.
          cam.z += 3.6 * smooth(0.2, 8, t);
          cam.pitch += 0.15 * smooth(3.4, 7.6, t) - 0.04 * smooth(7.6, 10, t);
        } else if (i !== 5) {
          j.weights = scores.map((_, k) => +(i === k));
          j.target = i;
          cam.z -= t * 1.15;
          cam.pitch += 0.006 * t;
          cam.x += 1.2 * Math.sin(t * 0.51);
          cam.yaw = -cam.x * 0.007;
        } else {
          j.select(3);
          cam.z -= 0.76 * t;
          cam.pitch += 0.003 * t;
          cam.x = sin(t * 0.16) * 4;
          cam.yaw = -cam.x * 0.008;
        }
        j.advance(t);
        return { cam, fields: j.fields() };
      };
    });
    const start = Date.now();
    for (const id of process.argv.slice(2).map(Number)) {
      const fps = id === 6 ? 24 : id === 5 ? 12 : 16,
        seconds = id === 6 ? 10 : id === 5 ? 20 : 6;
      fs.mkdirSync('work/clip' + id, { recursive: true });
      let pcm = await page.evaluate(
        async ({ id, seconds }) => {
          const sr = 44100,
            c = new OfflineAudioContext(2, seconds * sr, sr),
            inst = new Instrument(c);
          inst.volume(0.57);
          for (let n = 0; n < seconds * 40; n++) {
            const t = n / 40,
              { cam, fields } = take(id, t);
            inst.update(fields, cam, t);
          }
          const buf = await c.startRendering(),
            l = buf.getChannelData(0),
            r = buf.getChannelData(1),
            pcm = new Int16Array(buf.length * 2);
          for (let k = 0; k < buf.length; k++) {
            pcm[2 * k] = Math.round(l[k] * 32767);
            pcm[2 * k + 1] = Math.round(r[k] * 32767);
          }
          let data = [],
            b = new Uint8Array(pcm.buffer);
          for (let i = 0; i < b.length; i += 30000)
            data.push(btoa(String.fromCharCode(...b.subarray(i, i + 30000))));
          return data.join('');
        },
        { id, seconds },
      );
      fs.writeFileSync('work/clip' + id + '/audio.pcm', Buffer.from(pcm, 'base64'));
      for (let n = 0; n < fps * seconds; n++) {
        const path = 'work/clip' + id + '/' + String(n).padStart(4, '0') + '.jpg';

        const data = await page.evaluate(
          ({ id, t }) => {
            const { cam, fields } = take(id, t);
            engine.render(cam, fields);
            return world.toDataURL('image/jpeg', 0.97).split(',')[1];
          },
          { id, t: n / fps },
        );
        fs.writeFileSync(path, Buffer.from(data, 'base64'));
        if (n % 24 === 0) console.log(id, n, ((Date.now() - start) / 1000).toFixed(2));
      }
      console.log(id, 'done', ((Date.now() - start) / 1000).toFixed(2));
    }
  } finally {
    await browser.close();
  }
})();
