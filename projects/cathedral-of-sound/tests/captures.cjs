// Fixed-clock browser captures, independent of display refresh.
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const out = path.join(__dirname, '..', 'evidence');
const scenes = [
  ['opening', 0, 57],
  ['sound-experiences', 0, 57],
  ['revelation-1', 0, 128],
  ['revelation-2', 1, 128],
  ['revelation-3', 2, 128],
  ['revelation-4', 3, 128],
  ['revelation-5', 4, 128],
  ['pillar', 0, 88, [22.2, 72, 0.84, 0.25]],
  ['canopy', 0, 123, [1.2, 9, -0.022, 1.023]],
  ['aisle', 4, 97, [47.5, 80, -0.25, 0.49]],
  ['facet', 2, 101, [-41, 75, 0.57, 0.34]],
  ['orbit', 3, 131, [-26, 2, 0.72, 0.87]],
  ['pressure', 1, 136, [12, 11, -0.29, 0.34]],
  ['first-light', 0, 18],
  ['confluence', 0, 88],
  ['dissolution', 0, 165],
  ['transition-05', 0, 99, null, 3, 5],
  ['transition-10', 0, 99, null, 3, 10],
  ['transition-15', 0, 99, null, 3, 15],
  ['bronze-to-glass', 1, 102, null, 2, 11],
];
async function main() {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
    args: ['--enable-unsafe-swiftshader'],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
    p.on('pageerror', console.error);
    await p.goto((process.env.TEST_URL || 'http://127.0.0.1:3000/') + '?test');
    await p.evaluate(() => {
      for (let i = 1; i < scores.length; i++) engine.upload(i, packedArchitecture(i));
    });
    for (const scene of scenes) {
      const [name] = scene;
      if (process.argv.length > 2 && !process.argv.slice(2).includes(name)) continue;
      const result = await p.evaluate(([name, id, time, pose, to, seconds]) => {
        const cam = home(),
          j = new Journey();
        if (pose) [cam.x, cam.z, cam.yaw, cam.pitch] = pose;
        j.times.fill(time);
        j.flow = time;
        j.target = id;
        j.weights = scores.map((_, k) => +(k === id));
        if (to != null) {
          j.select(to);
          j.advance(seconds);
          if (to === 3) {
            cam.z -= 0.76 * seconds;
            cam.pitch += 0.003 * seconds;
            cam.x = sin(seconds * 0.16) * 4;
            cam.yaw = -cam.x * 0.008;
          }
        }
        const withUI = ['opening', 'sound-experiences'].includes(name);
        if (name === 'sound-experiences') setMenu('library');
        engine.render(cam, j.fields());
        if (engine.gl.getError()) throw Error('GL error drawing ' + name);
        return withUI ? null : world.toDataURL('image/jpeg', 0.967).split(',')[1];
      }, scene);
      if (result) fs.writeFileSync(path.join(out, name + '.jpg'), Buffer.from(result, 'base64'));
      else await p.screenshot({ path: path.join(out, name + '.png') });
      console.log(name);
    }
  } finally {
    await b.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
