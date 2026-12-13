// Measures frame times on this machine. Run: npm run benchmark
// Set HEADED=1 to measure in a visible window, QUALITIES=balanced to limit the settings.
// Each view warms up for 5 s and is then sampled for 30 s while the watch runs at 1×.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { environment, launch, open, ROOT, serveBuild, settled } from './harness.mjs';

const WARM_UP = 5000;
const SAMPLE = Number(process.env.SAMPLE_MS ?? 30000);
const VIEWPORT = { width: 1672, height: 941 };
const VIEWS = [
  ['opening', 'Chapter 1, assembled watch', 1],
  ['transmission', 'Chapter 4, gear train', 4],
  ['escapement', 'Chapter 5, escapement with linked view', 5],
];
const QUALITIES = (process.env.QUALITIES ?? 'balanced,low').split(',');

const server = await serveBuild();
const browser = await launch({ headless: process.env.HEADED ? false : true });
const runs = [];
let env;

// What an empty page manages: no scene can show more frames than this here.
const blank = await (await browser.newContext({ viewport: VIEWPORT })).newPage();
await blank.goto('about:blank');
await blank.waitForTimeout(1500);
const ceiling = await blank.evaluate(
  () =>
    new Promise((done) => {
      const t = [];
      const f = (now) => (t.push(now) < 400 ? requestAnimationFrame(f) : done((t.at(-1) - t[0]) / (t.length - 1)));
      requestAnimationFrame(f);
    }),
);
await blank.context().close();
console.log(`empty page: ${(1000 / ceiling).toFixed(1)} fps`);

for (const quality of QUALITIES) {
  for (const [view, label, chapter] of VIEWS) {
    const { ctx, page, errors, readyMs } = await open(browser, server.url, { viewport: VIEWPORT });
    env ??= await environment(page);
    await page.evaluate(([q, c]) => { window.journey.setPref('quality', q); window.journey.chapter(c); }, [quality, chapter]);
    await settled(page);
    const r = await page.evaluate(
      async ([warm, sample]) => {
        const j = window.journey;
        // Draw every animation frame, and keep the resolution fixed so the numbers describe one setting.
        j.stage.continuous = true;
        const frame = () => new Promise((f) => requestAnimationFrame(f));
        let t = await frame();
        const end = t + warm;
        while (t < end) t = await frame();
        const startFrames = j.stage.framesRendered;
        const startSim = j.mech.snapshot().simTime;
        const start = t;
        const times = [];
        while (t - start < sample) {
          const n = await frame();
          times.push(n - t);
          t = n;
        }
        const drawn = j.stage.framesRendered - startFrames;
        const simulated = j.mech.snapshot().simTime - startSim;
        // Rough cost of one frame including the GPU: force completion with a pixel read.
        const gl = j.stage.renderer.getContext();
        const px = new Uint8Array(4);
        const cost = [];
        for (let i = 0; i < 60; i++) {
          await frame();
          const a = performance.now();
          j.stage.invalidate();
          j.stage.frame(j.mech.snapshot(), 0);
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
          cost.push(performance.now() - a);
        }
        // Cost without waiting for the display: draw back to back, forcing completion each time.
        const batch = () => {
          const a = performance.now();
          for (let i = 0; i < 20; i++) {
            j.stage.invalidate();
            j.stage.frame(j.mech.snapshot(), 0);
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
          }
          return (performance.now() - a) / 20;
        };
        const back = [1, 2, 3, 4, 5].map(batch).sort((a, b) => a - b);
        j.stage.continuous = false;
        const s = [...times].sort((a, b) => a - b);
        const c = cost.sort((a, b) => a - b);
        const at = (a, p) => +a[Math.min(a.length - 1, Math.floor(a.length * p))].toFixed(2);
        const seconds = times.reduce((a, b) => a + b, 0) / 1000;
        return {
          seconds: +seconds.toFixed(2),
          frames: times.length,
          drawn,
          fps: +(times.length / seconds).toFixed(1),
          medianMs: at(s, 0.5),
          p95Ms: at(s, 0.95),
          p99Ms: at(s, 0.99),
          maxMs: +s.at(-1).toFixed(2),
          stallsOver50ms: times.filter((x) => x > 50).length,
          stallsOver100ms: times.filter((x) => x > 100).length,
          simulatedSeconds: +simulated.toFixed(2),
          backToBackMs: +back[2].toFixed(2),
          syncedFrameCostMedianMs: at(c, 0.5),
          syncedFrameCostP95Ms: at(c, 0.95),
          drawCalls: j.stage.lastStats.calls,
          triangles: j.stage.lastStats.triangles,
          textures: j.stage.lastStats.textures,
          programs: j.stage.lastStats.programs,
          pixelRatio: j.stage.pixelRatio,
          canvas: `${j.stage.renderer.domElement.width}x${j.stage.renderer.domElement.height}`,
          jsHeapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 2 ** 20).toFixed(1) : null,
        };
      },
      [WARM_UP, SAMPLE],
    );
    runs.push({ view, label, quality, readyMs, ...r, errors });
    console.log(`${quality.padEnd(9)}${view.padEnd(13)}${r.fps} fps  median ${r.medianMs}  p95 ${r.p95Ms}  max ${r.maxMs}  >50ms ${r.stallsOver50ms}  back-to-back ${r.backToBackMs}  synced ${r.syncedFrameCostMedianMs}/${r.syncedFrameCostP95Ms} ms  calls ${r.drawCalls}  tris ${r.triangles}  ${r.canvas}`);
    await ctx.close();
  }
}
await browser.close();
await server.close();

const out = {
  method: {
    build: 'production build served locally by vite preview',
    mode: process.env.HEADED ? 'headed window' : 'headless browser with hardware GPU',
    viewport: `${VIEWPORT.width}x${VIEWPORT.height}`,
    devicePixelRatio: 1,
    warmUpMs: WARM_UP,
    sampleMs: SAMPLE,
    metric: 'intervals between requestAnimationFrame callbacks while drawing every frame',
    emptyPageMs: +ceiling.toFixed(2),
    backToBack: 'median of 5 batches of 20 draws, each forced to finish, without waiting for the display',
    syncedFrameCost: '60 extra frames, each timed around one draw plus a blocking one-pixel read',
  },
  environment: env,
  runs,
};
// Headless and headed runs are kept side by side in one file.
const file = `${ROOT}benchmark.json`;
const all = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
all[process.env.HEADED ? 'headed' : 'headless'] = out;
writeFileSync(file, `${JSON.stringify(all, null, 2)}\n`);
process.exit(runs.some((r) => r.errors.length) ? 1 : 0);
