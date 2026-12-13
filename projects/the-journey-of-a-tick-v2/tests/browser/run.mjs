// Browser acceptance tests. IDs refer to the Model Contract (M), the Integrated
// Specification (P) and the Evidence Pack (A). Run: npm run test:browser [-- filter]
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { DOCS, environment, frames, launch, open, serveBuild, settled, snapshot } from './harness.mjs';

const tests = [];
const test = (ids, name, run) => tests.push({ ids, name, run });
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: expected ${b} ± ${tol}, got ${a}`);
const id = (x) => `[data-testid="${x}"]`;
const click = (page, x) => page.locator(id(x)).first().click();
const text = async (page, x) => (await page.locator(id(x)).first().textContent()).trim();
/** Only the mechanical part of the state. */
const same = (a, b, what) => assert.deepEqual(a, b, what);

// ---- opening ------------------------------------------------------------------------

test('P01, A01', 'First frame: running watch, crown right, small seconds at 9, title, scope note, action', async ({ open }) => {
  const { page } = await open();
  assert.match(await text(page, 'indicated-time'), /^10:08:0\d$/);
  assert.equal(await page.locator('h1').textContent(), 'The Journey of a Tick');
  await page.getByText('How does a spring').first().waitFor({ state: 'visible' });
  assert.match(await text(page, 'disclosure'), /^Educational reconstruction based on ETA 6497-1\.$/);
  assert.equal(await text(page, 'hero-action'), 'Reveal the movement');
  assert.ok(await page.locator(id('hero-action')).isEnabled());
  const at = await page.evaluate(() => {
    const s = window.journey.stage;
    return { crown: s.anchor('crown'), hour: s.project(0, 0, 0), fourth: s.project(...s.shaftPosition('fourthWheel'), 0), box: s.renderer.domElement.getBoundingClientRect().toJSON() };
  });
  assert.ok(at.crown.x > at.hour.x + 100, 'crown is right of centre');
  assert.ok(at.fourth.x < at.hour.x - 40 && Math.abs(at.fourth.y - at.hour.y) < 60, 'small seconds shaft is at 9');
  const a = await snapshot(page);
  await page.waitForTimeout(1000);
  const b = await snapshot(page);
  assert.ok(b.releases - a.releases >= 3 && b.releases - a.releases <= 7, `about five releases a second, got ${b.releases - a.releases}`);
  assert.equal(a.status, 'running');
});

test('P01', 'The 3D canvas is not blank and nothing covers the watch face', async ({ open }) => {
  const { page } = await open();
  const shot = await page.screenshot();
  const colours = await page.evaluate(async (b64) => {
    const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
    const c = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d');
    c.drawImage(bmp, 0, 0);
    const p = window.journey.stage.project(0, 5, 0);
    const r = window.journey.ui.scene.getBoundingClientRect();
    const d = c.getImageData(p.x + r.left - 60, p.y + r.top - 60, 120, 120).data;
    let sum = 0;
    const seen = new Set();
    for (let i = 0; i < d.length; i += 4) {
      sum += (d[i] + d[i + 1] + d[i + 2]) / 3;
      seen.add((d[i] >> 3) * 1024 + (d[i + 1] >> 3) * 32 + (d[i + 2] >> 3));
    }
    return { mean: sum / (d.length / 4), distinct: seen.size };
  }, shot.toString('base64'));
  assert.ok(colours.mean > 90, `light dial expected, mean level ${colours.mean}`);
  assert.ok(colours.distinct > 20, `detail expected, ${colours.distinct} colours`);
});

test('P01', 'Every closed part is built right side out', async ({ open }) => {
  const { page } = await open();
  const r = await page.evaluate(() => {
    const bad = [];
    let closed = 0;
    for (const [id, part] of window.journey.stage.reg.parts)
      part.root.traverse((m) => {
        if (!m.isMesh || m.userData.component !== id) return;
        const p = m.geometry.attributes.position;
        const ix = m.geometry.index;
        const key = (i) => [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 2000)).join();
        const open = new Map();
        let volume = 0;
        for (let i = 0; i < (ix ? ix.count : p.count); i += 3) {
          const q = [0, 1, 2].map((k) => (ix ? ix.getX(i + k) : i + k));
          const k = q.map(key);
          if (new Set(k).size < 3) continue;
          for (let e = 0; e < 3; e++) {
            const to = `${k[e]}|${k[(e + 1) % 3]}`;
            const back = `${k[(e + 1) % 3]}|${k[e]}`;
            if (open.get(back)) open.set(back, open.get(back) - 1);
            else open.set(to, (open.get(to) ?? 0) + 1);
          }
          const [a, b, c] = q.map((j) => [p.getX(j), p.getY(j), p.getZ(j)]);
          volume += (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
        }
        if ([...open.values()].some((v) => v > 0)) return;
        closed++;
        if (volume <= 0) bad.push(id);
      });
    return { closed, bad };
  });
  assert.ok(r.closed > 50, `${r.closed} closed parts checked`);
  same(r.bad, [], 'parts that are inside out');
});

// ---- one state, many views ------------------------------------------------------------

test('P02, M06, A05', 'Chapters, layers, selection, tabs and camera never change the mechanism', async ({ open }) => {
  const { page } = await open();
  await click(page, 'play');
  const before = await snapshot(page);
  assert.equal(before.transport, 'paused');
  for (const c of [2, 3, 4, 5, 6, 1, 5, 2, 6, 3, 1, 4]) {
    await click(page, `chapter-${c}`);
    assert.equal(await page.locator('[aria-current="step"]').getAttribute('data-testid'), `chapter-${c}`);
  }
  same(await snapshot(page), before, 'after visiting chapters in mixed order');
  await page.evaluate(() => {
    const j = window.journey;
    j.chapter(1); j.toggleSeparated(); j.toggleSeparated();
    j.chapter(2);
    for (const r of ['energy', 'transmission', 'regulation', 'display', null]) j.region(r);
    j.layer('bridges', false); j.layer('plate', false); j.labels(false);
    j.select('barrel'); j.select('balance'); j.select(null);
    for (const t of ['components', 'data', 'overview']) j.tab(t);
    for (const m of ['left', 'up', 'in', 'out', 'right', 'down', 'reset']) j.camera(m);
    j.chapter(6); j.seeThrough();
  });
  await page.waitForTimeout(700);
  same(await snapshot(page), before, 'after layers, regions, selection, tabs and camera');
});

test('P02, M06', 'Motion carries on without a jump while chapters change', async ({ open }) => {
  const { page } = await open();
  const r = await page.evaluate(async () => {
    const j = window.journey;
    const wait = (ms) => new Promise((f) => setTimeout(f, ms));
    const out = [];
    for (const c of [2, 5, 3, 6, 4, 1]) {
      const a = j.mech.snapshot();
      j.chapter(c);
      const b = j.mech.snapshot();
      out.push({ instant: b.q - a.q, releases: b.releases - a.releases });
      await wait(250);
    }
    return out;
  });
  for (const x of r) same(x, { instant: 0, releases: 0 }, 'changing chapter takes no mechanical time');
});

test('M06, A05', 'Pause freezes the exact state; reset restores every default but keeps preferences', async ({ open }) => {
  const { page } = await open();
  await page.waitForTimeout(300);
  await click(page, 'play');
  const a = await snapshot(page);
  await frames(page);
  assert.equal(await text(page, 'status'), 'Paused');
  await page.waitForTimeout(900);
  same(await snapshot(page), a, 'unchanged after 0.9 s of pause');
  await click(page, 'open-settings');
  await page.locator(id('set-sound')).check();
  await page.locator(id('set-reducedMotion')).check();
  await page.keyboard.press('Escape');
  await click(page, 'chapter-3');
  await click(page, 'wind');
  await click(page, 'speed-0.25');
  await click(page, 'chapter-2');
  await click(page, 'separate');
  await page.evaluate(() => { window.journey.select('barrel'); window.journey.camera('left'); });
  await click(page, 'reset');
  const s = await snapshot(page);
  same([s.transport, s.status, s.speed, s.reserveRatio, s.arborTurns], ['playing', 'running', 1, 0.5, 0], 'mechanical defaults');
  assert.ok(s.releases <= 2 && s.indicatedSeconds - (10 * 3600 + 8 * 60) < 0.5, 'time is 10:08:00 again');
  const p = await page.evaluate(() => {
    const { p, prefs, stage } = window.journey;
    return { chapter: p.chapter, separated: p.separated, selected: p.selected, tab: p.tab, displaced: stage.director.isDisplaced, sound: prefs.sound, reducedMotion: prefs.reducedMotion };
  });
  same(p, { chapter: 1, separated: false, selected: null, tab: 'overview', displaced: false, sound: true, reducedMotion: true }, 'presentation defaults, preferences kept');
});

test('P03, M10', 'Shafts keep their places in every view and layer', async ({ open }) => {
  const { page } = await open();
  const r = await page.evaluate(async () => {
    const j = window.journey;
    const ids = ['barrel', 'centreWheel', 'thirdWheel', 'fourthWheel', 'escapeWheel', 'palletFork', 'balance'];
    const read = () => JSON.stringify(ids.map((i) => j.stage.shaftPosition(i)));
    const frame = () => new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)));
    const seen = new Set([read()]);
    for (const c of [1, 2, 3, 4, 5, 6]) { j.chapter(c); await frame(); seen.add(read()); }
    j.chapter(1); j.toggleSeparated(); await frame(); seen.add(read());
    j.chapter(2); j.toggleSeparated(); await frame(); seen.add(read());
    return [...seen];
  });
  assert.equal(r.length, 1, 'one set of shaft positions');
});

test('M03, A03, P03', 'Drawn wheels and hands turn by the contract ratios', async ({ open }) => {
  const { page } = await open();
  // Degrees per release, clockwise from the dial, written out from Model Contract section 4.
  const oracle = { barrel: -0.0025, centreWheel: 0.02, thirdWheel: -0.16, fourthWheel: 1.2, escapeWheel: -12, hourHand: 1 / 600, minuteHand: 0.02, secondHand: 1.2 };
  const read = () => page.evaluate((ids) => ({ q: window.journey.mech.snapshot().q, a: Object.fromEntries(ids.map((i) => [i, window.journey.stage.renderedAngle(i)])) }), Object.keys(oracle));
  await page.evaluate(() => { window.journey.togglePlay(); window.journey.chapter(4); });
  await frames(page);
  const a = await read();
  const checkAgainst = (b, what) => {
    for (const [k, perRelease] of Object.entries(oracle)) {
      const turned = (-(b.a[k] - a.a[k]) * 180) / Math.PI;
      const off = (((turned - perRelease * (b.q - a.q)) % 360) + 540) % 360 - 180;
      near(off, 0, 0.001, `${what}: ${k}, degrees`);
    }
  };
  // Through one release, including positions inside the impulse and the drop.
  for (const dt of [0.17, 0.004, 0.006, 0.006, 0.004, 0.004, 0.1]) {
    await page.evaluate((d) => window.journey.mech.advance(d), dt);
    await frames(page);
    checkAgainst(await read(), 'mid-release');
  }
  await page.evaluate(() => window.journey.mech.advance(3600));
  await frames(page);
  checkAgainst(await read(), 'after one hour');
});

test('M02, A01', 'Sixty simulated seconds and one hour on the dial', async ({ open }) => {
  const { page } = await open();
  await click(page, 'play');
  const a = await snapshot(page);
  await page.evaluate(() => window.journey.mech.advance(60));
  const b = await snapshot(page);
  assert.equal(b.releases - a.releases, 300);
  near(b.u, a.u, 1e-7, 'same phase');
  near(b.indicatedSeconds - a.indicatedSeconds, 60, 1e-6, 'dial');
  await page.evaluate(() => window.journey.mech.advance(3600));
  assert.equal((await snapshot(page)).releases - b.releases, 18000);
  await frames(page);
  assert.match(await text(page, 'indicated-time'), /^11:09:0\d$/);
});

test('M05, A05', 'Real elapsed time: 1×, 0.25× and 0.1× advance the model at their own rate', async ({ open }) => {
  const { page } = await open();
  for (const [speed, wall] of [[1, 2000], [0.25, 4000], [0.1, 2000]]) {
    const r = await page.evaluate(async ([v, ms]) => {
      const j = window.journey;
      j.mech.setSpeed(v);
      const frame = () => new Promise((f) => requestAnimationFrame(f));
      await frame();
      let t0 = await frame();
      const s0 = j.mech.snapshot().simTime;
      let t = t0;
      while (t - t0 < ms) t = await frame();
      return { wall: (t - t0) / 1000, sim: j.mech.snapshot().simTime - s0 };
    }, [speed, wall]);
    near(r.sim / r.wall, speed, speed * 0.03, `speed ${speed}: simulated / wall`);
  }
});

test('P06, M05', 'A stalled page does not catch up', async ({ open }) => {
  const { page } = await open();
  const a = await page.evaluate(() => {
    const s = window.journey.mech.snapshot();
    const until = performance.now() + 2000;
    while (performance.now() < until);
    return s.simTime;
  });
  await frames(page, 2);
  const b = (await snapshot(page)).simTime;
  assert.ok(b - a < 0.6, `two seconds of blocking added ${(b - a).toFixed(2)} s`);
});

test('P06, M05', 'A hidden tab stands still and resumes from the same state (tab hiding simulated)', async ({ open }) => {
  // Automated pages always report themselves as visible, so this reproduces what a browser
  // does to a hidden tab: animation frames stop and visibilitychange fires.
  const { page } = await open({
    init: () => {
      const raf = window.requestAnimationFrame.bind(window);
      const waiting = [];
      let hidden = false;
      window.requestAnimationFrame = (f) => raf((t) => (hidden ? waiting.push(f) : f(t)));
      Object.defineProperty(document, 'visibilityState', { get: () => (hidden ? 'hidden' : 'visible') });
      Object.defineProperty(document, 'hidden', { get: () => hidden });
      window.setHidden = (v) => {
        hidden = v;
        document.dispatchEvent(new Event('visibilitychange'));
        if (!v) for (const f of waiting.splice(0)) raf(f);
      };
    },
  });
  await page.evaluate(() => window.setHidden(true));
  await page.waitForTimeout(100);
  const a = await snapshot(page);
  await page.waitForTimeout(3000);
  same(await snapshot(page), a, 'nothing happens while hidden');
  const gap = await page.evaluate(async () => {
    const before = window.journey.mech.snapshot().simTime;
    window.setHidden(false);
    await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(f))));
    return window.journey.mech.snapshot().simTime - before;
  });
  assert.ok(gap < 0.4, `resuming added ${gap.toFixed(2)} s`);
});

test('P08, M05', 'When frames stay slow, resolution falls in steps and the model is unaffected', async ({ open }) => {
  // Slow frames are produced for real: every animation frame is blocked for 60 ms.
  const { page } = await open({
    init: () => {
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (f) =>
        raf((t) => {
          const until = performance.now() + (window.slow ? 60 : 0);
          while (performance.now() < until);
          f(t);
        });
    },
  });
  const look = () =>
    page.evaluate(() => {
      const j = window.journey;
      return { ratio: j.stage.pixelRatio, width: j.stage.renderer.domElement.width, box: j.stage.renderer.domElement.getBoundingClientRect().width };
    });
  const before = await look();
  await page.evaluate(() => (window.slow = true));
  await page.waitForFunction((r) => window.journey.stage.pixelRatio < r, before.ratio, { timeout: 20000 });
  await page.waitForFunction((r) => window.journey.stage.pixelRatio < r * 0.62, before.ratio, { timeout: 30000 });
  await page.waitForTimeout(6000);
  const run = await page.evaluate(async () => {
    const j = window.journey;
    const frame = () => new Promise((f) => requestAnimationFrame(() => f(performance.now())));
    const a = { t: await frame(), s: j.mech.snapshot().simTime };
    let t = a.t;
    while (t - a.t < 4000) t = await frame();
    return (j.mech.snapshot().simTime - a.s) / ((t - a.t) / 1000);
  });
  const after = await look();
  near(after.ratio / before.ratio, 0.61, 0.015, 'lowest resolution, share of the original');
  assert.ok(after.width < before.width * 0.65, `canvas pixels across: ${before.width} then ${after.width}`);
  near(after.box, before.box, 1, 'size on screen');
  near(run, 1, 0.05, 'simulated / wall time while slow');
  assert.ok(await page.locator(id('disclosure')).isVisible());
});

// ---- energy ------------------------------------------------------------------------------

test('M07, A06', 'Five releases left, exactly five happen, the watch stops, winding and restart continue correctly', async ({ open }) => {
  const { page } = await open();
  await click(page, 'chapter-3');
  await page.evaluate(() => {
    window.log = [];
    window.journey.mech.on((e) => window.log.push(e.type));
  });
  await click(page, 'near-depletion');
  await page.waitForFunction(() => window.journey.mech.snapshot().status === 'depleted', null, { timeout: 8000 });
  const log = await page.evaluate(() => window.log);
  assert.equal(log.slice(log.indexOf('near-depletion-applied') + 1).filter((x) => x === 'release').length, 5);
  const dead = await snapshot(page);
  assert.equal(dead.reserve, 0);
  assert.ok(dead.atSafeLock && dead.lockedOn, 'stopped at a safe lock');
  await frames(page);
  assert.match(await text(page, 'status'), /Run down/);
  assert.match(await text(page, 'live'), /run down/i);
  await page.waitForTimeout(600);
  assert.equal((await snapshot(page)).releases, dead.releases, 'no further releases');
  await click(page, 'wind');
  const wound = await snapshot(page);
  near(wound.reserveRatio, 0.1, 1e-9, 'reserve after one wind');
  assert.equal(wound.q, dead.q, 'winding does not move the hands');
  assert.equal(wound.status, 'depleted', 'needs an explicit restart');
  await click(page, 'restart-energy');
  await page.waitForFunction((n) => window.journey.mech.snapshot().releases > n, dead.releases);
  const log2 = await page.evaluate(() => window.log);
  assert.equal(log2.at(-1), 'release');
  const next = await snapshot(page);
  near(next.q - dead.q, next.releases - dead.releases, 1, 'no repeated release');
});

test('M07, A06, P05', 'Winding by button, by crown drag and by key; it stops at full', async ({ open }) => {
  const { page } = await open();
  await click(page, 'chapter-3');
  await click(page, 'play');
  await settled(page);
  const q = (await snapshot(page)).q;
  await click(page, 'wind');
  near((await snapshot(page)).reserveRatio, 0.6, 1e-4, 'button');
  await page.keyboard.press('w');
  near((await snapshot(page)).reserveRatio, 0.7, 1e-4, 'key');
  const at = await page.evaluate(() => {
    const a = window.journey.stage.anchor('crown');
    const r = window.journey.ui.canvasHost.getBoundingClientRect();
    return { x: a.x + r.left, y: a.y + r.top };
  });
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await page.mouse.move(at.x, at.y + 70, { steps: 8 });
  await page.mouse.up();
  near((await snapshot(page)).reserveRatio, 0.8, 1e-4, 'crown drag');
  // Releases before the pause used a few units, so the last wind only tops up and is clamped.
  for (let i = 0; i < 3; i++) await page.keyboard.press('w');
  near((await snapshot(page)).reserveRatio, 1, 1e-9, 'full');
  await frames(page);
  assert.ok(await page.locator(id('wind')).isDisabled(), 'winding is off when full');
  assert.equal((await snapshot(page)).q, q, 'hands never moved');
});

// ---- inside a tick ----------------------------------------------------------------------------

test('P04, M01, M04, A02, A04', 'Stepping shows unlock, impulse, drop, opposite lock and free swing on both pallets', async ({ open }) => {
  const { page } = await open();
  await click(page, 'chapter-5');
  await click(page, 'play');
  const start = await snapshot(page);
  // Begin from the start of a beat.
  while ((await snapshot(page)).u !== 0) {
    await click(page, 'step');
    await page.waitForFunction(() => window.journey.stepping === null, null, { timeout: 5000 });
  }
  const seen = [];
  const first = await snapshot(page);
  for (let i = 0; i < 10; i++) {
    const before = await snapshot(page);
    await click(page, 'step');
    await page.waitForFunction(() => window.journey.stepping === null, null, { timeout: 5000 });
    await frames(page);
    const s = await snapshot(page);
    seen.push({ title: await text(page, 'phase-title'), pallet: await text(page, 'active-pallet'), committed: s.releases - before.releases, moved: s.q - before.q, locked: s.lockedOn });
  }
  same(seen.map((x) => x.title), [...Array(2)].flatMap(() => ['Unlock: done', 'Impulse: done', 'Drop: done', 'Opposite lock: done', 'Free swing: done']), 'phase order');
  const pallets = seen.map((x) => x.pallet.match(/entry|exit/)[0]);
  assert.equal(new Set(pallets.slice(0, 5)).size, 1);
  assert.equal(new Set(pallets.slice(5)).size, 1);
  assert.notEqual(pallets[0], pallets[5], 'pallets alternate');
  same(seen.map((x) => x.committed), [0, 0, 1, 0, 0, 0, 0, 1, 0, 0], 'one release per beat, at the end of the drop');
  for (const i of [0, 3, 4, 5, 8, 9]) near(seen[i].moved, 0, 1e-9, `train is still in ${seen[i].title}`);
  assert.equal(seen[1].locked, null);
  const end = await snapshot(page);
  near(end.indicatedSeconds - first.indicatedSeconds, 0.4, 1e-9, 'two releases are 0.4 s on the dial');
  near(end.u, 0, 1e-9, 'same phase');
  assert.equal(await text(page, 'releases'), String(end.releases));
  assert.ok(end.releases > start.releases);
});

test('P04, M08', 'Holding the balance is not the same as pausing', async ({ open }) => {
  const { page } = await open();
  await click(page, 'chapter-5');
  // Pause in the middle of an impulse, then ask for a hold: it must wait and must not move anything.
  await page.evaluate(() => {
    const j = window.journey;
    j.togglePlay();
    while (j.mech.snapshot().phase !== 'impulse') j.mech.advance(0.002);
  });
  const mid = await snapshot(page);
  await click(page, 'hold');
  const asked = await snapshot(page);
  assert.equal(asked.status, 'stop-requested');
  same([asked.u, asked.q, asked.transport], [mid.u, mid.q, 'paused'], 'nothing moves while paused');
  await frames(page);
  assert.match(await text(page, 'hold'), /Stopping/);
  await click(page, 'play');
  await page.waitForFunction(() => window.journey.mech.snapshot().status === 'stopped');
  const held = await snapshot(page);
  assert.ok(held.atSafeLock);
  assert.equal(held.transport, 'playing', 'time still runs; the mechanism is held');
  await page.waitForTimeout(700);
  const later = await snapshot(page);
  same([later.releases, later.q, later.u], [held.releases, held.q, held.u], 'train and balance stay put');
  await frames(page);
  assert.match(await text(page, 'status'), /Balance held/);
  await click(page, 'restart');
  await page.waitForFunction((n) => window.journey.mech.snapshot().releases === n + 1, held.releases);
});

test('P04, L2', 'Prediction gives an answer and can be tried', async ({ open }) => {
  const { page } = await open();
  await click(page, 'chapter-5');
  await page.locator('[data-testid^="predict-"]').first().click();
  assert.match(await text(page, 'prediction-result'), /stays locked/);
  await click(page, 'try-hold');
  await page.waitForFunction(() => window.journey.mech.snapshot().status === 'stopped');
});

test('M10, A04', 'The contact marker sits on the pallet that holds the wheel, on both sides', async ({ open }) => {
  const { page } = await open();
  await page.evaluate(() => { const j = window.journey; j.prefs.reducedMotion = true; j.stage.reducedMotion = true; j.chapter(5); j.togglePlay(); });
  for (let beat = 0; beat < 2; beat++) {
    await page.evaluate(() => { const j = window.journey; do j.mech.stepPhase(); while (j.mech.snapshot().phase !== 'unlock' || j.mech.snapshot().u !== 0); });
    await frames(page);
    const r = await page.evaluate(() => {
      const j = window.journey;
      const s = j.mech.snapshot();
      const c = j.stage.contact(s);
      const f = j.stage.project(...j.stage.shaftPosition('palletFork'), 0);
      const w = j.stage.project(...j.stage.shaftPosition('escapeWheel'), 0);
      return { locked: s.lockedOn, above: c.y < f.y, between: c.x > w.x && c.x < f.x + 20 };
    });
    assert.ok(r.between, 'contact is on the wheel side of the fork');
    // In this view the exit pallet is the upper one.
    assert.equal(r.above, r.locked === 'exit', `${r.locked} pallet`);
  }
});

// ---- time ------------------------------------------------------------------------------------------

test('C09, L4', 'Chapter 6 counters agree with the model; the dial can be opened', async ({ open }) => {
  const { page } = await open();
  await click(page, 'chapter-6');
  await click(page, 'play');
  await page.evaluate(() => window.journey.mech.advance(125));
  await frames(page);
  const s = await snapshot(page);
  assert.equal((await text(page, 'releases')).replace(/\D/g, ''), String(s.releases));
  assert.equal(await text(page, 'indicated'), await text(page, 'indicated-time'));
  await click(page, 'see-through');
  assert.ok(await page.evaluate(() => !window.journey.stage.isPresent('dial') && window.journey.stage.isPresent('fourthWheel')));
  await click(page, 'see-through');
  assert.ok(await page.evaluate(() => window.journey.stage.isPresent('dial')));
});

test('L1–L4, P05', 'Self-check can be completed and explains wrong answers', async ({ open }) => {
  const { page } = await open();
  await click(page, 'chapter-6');
  const groups = await page.locator('.quiz fieldset').count();
  assert.equal(groups, 4);
  for (let g = 0; g < groups; g++) {
    const set = page.locator('.quiz fieldset').nth(g);
    for (let i = 0; i < (await set.locator('input').count()); i++) {
      await set.locator('input').nth(i).check();
      if (/^Right/.test(await set.locator('.feedback').textContent())) break;
      assert.match(await set.locator('.feedback').textContent(), /Try another/);
    }
  }
  assert.match(await text(page, 'quiz-score'), /All four are right/);
});

test('P09, A07', 'Rate experiment matches T03 and leaves the watch alone', async ({ open }) => {
  const { page } = await open();
  await click(page, 'play');
  const before = await snapshot(page);
  await click(page, 'tab-data');
  const set = (which, v) => page.locator(id(which)).fill(String(v));
  for (const [ppm, days, shown, oneDay] of [[100, 1, /8\.64 s ahead/, '+8.64 s'], [0, 1, /exactly on time/, '0.00 s'], [-100, 1, /8\.64 s behind/, '−8.64 s'], [50, 30, /129\.6 s ahead/, '+4.32 s']]) {
    await set('rate-ppm', ppm);
    await set('rate-days', days);
    assert.match(await text(page, 'rate-result'), shown);
    assert.equal(await text(page, 'rate-1'), oneDay);
  }
  same(await snapshot(page), before, 'mechanical state');
});

// ---- selection and labels ---------------------------------------------------------------------------

test('V02, P05', 'A part can be chosen in the view or in the list, and both stay linked', async ({ open }) => {
  const { page } = await open();
  await click(page, 'chapter-4');
  await settled(page);
  const at = await page.evaluate(() => {
    const p = window.journey.stage.centreOf('barrel', 0);
    const r = window.journey.ui.canvasHost.getBoundingClientRect();
    return { x: p.x + r.left + 70, y: p.y + r.top - 50 };
  });
  await page.mouse.click(at.x, at.y);
  assert.match(await page.evaluate(() => window.journey.p.selected), /^barrel/);
  await click(page, 'tab-components');
  await click(page, 'component-thirdWheel');
  assert.equal(await text(page, 'detail-name'), 'Third wheel');
  assert.match(await text(page, 'live'), /^Third wheel selected/);
  await click(page, 'chapter-1');
  await click(page, 'tab-components');
  assert.equal(await page.evaluate(() => window.journey.p.selected), 'thirdWheel', 'kept across chapters');
  assert.match(await page.locator('.detail-meta').textContent(), /not shown in this view/);
  await click(page, 'clear-selection');
  assert.equal(await page.evaluate(() => window.journey.p.selected), null);
});

test('M09, P03, P07', 'Scope labels stay visible in every chapter and model values are named as such', async ({ open }) => {
  const { page } = await open();
  const expected = { 2: /Reconstructed layout/, 3: /illustrative/, 4: /model parameters, not verified ETA values/, 5: /not measured/, 6: /original design/ };
  for (const c of [1, 2, 3, 4, 5, 6]) {
    await click(page, `chapter-${c}`);
    assert.ok(await page.locator(id('disclosure')).isVisible(), `scope note in chapter ${c}`);
    if (expected[c]) assert.match(await text(page, 'disclosure-local'), expected[c]);
  }
  await click(page, 'tab-data');
  await page.getByText('Gear train: model parameters, not ETA data').waitFor();
  const specs = await page.locator('.specs').textContent();
  for (const s of ['46 h', '52 h', '18,000', '17']) assert.ok(specs.includes(s), `specification ${s}`);
  await click(page, 'open-evidence');
  const drawer = await page.locator('#dialog-evidence').textContent();
  for (const s of ['S01', 'S02', 'S03', 'S04', 'CT 6497-1 FDE 482160 13', 'Not claimed', 'No watchmaker has reviewed', 'SIL Open Font License']) assert.ok(drawer.includes(s), `evidence drawer: ${s}`);
});

/** Put the app in one of its views. */
const VIEWS = {
  'watch, separated': (j) => j.toggleSeparated(),
  'movement': (j) => j.chapter(2),
  'movement, separated': (j) => { j.chapter(2); j.toggleSeparated(); },
  'energy storage': (j) => { j.chapter(2); j.region('energy'); },
  'transmission': (j) => { j.chapter(2); j.region('transmission'); },
  'regulation': (j) => { j.chapter(2); j.region('regulation'); },
  'time indication': (j) => { j.chapter(2); j.region('display'); },
  'chapter 3': (j) => j.chapter(3),
  'chapter 4': (j) => j.chapter(4),
  'chapter 5': (j) => j.chapter(5),
  'chapter 6': (j) => j.chapter(6),
  'chapter 6, see-through': (j) => { j.chapter(6); j.seeThrough(); },
};
const show = async (page, name) => {
  await page.evaluate(`(${VIEWS[name]})(window.journey)`);
  await settled(page);
};

test('P05', 'In every view, every label touches the part it names, also while the parts move', async ({ open }) => {
  for (const name of Object.keys(VIEWS)) {
    const { page, ctx } = await open();
    await show(page, name);
    const r = await page.evaluate(() => {
      const j = window.journey;
      if (j.mech.snapshot().transport === 'playing') j.togglePlay();
      const ids = [...document.querySelectorAll('.label')].map((l) => l.dataset.label);
      const hits = Object.fromEntries(ids.map((id) => [id, 0]));
      const other = {};
      const N = 25;
      for (let k = 0; k < N; k++) {
        // Uneven steps, so the balance is met at all angles.
        for (let i = 0; i < 40; i++) j.mech.advance(0.0017 + 0.0004 * (k % 3));
        j.stage.invalidate();
        j.stage.frame(j.mech.snapshot(), 0);
        for (const id of ids) {
          const a = j.stage.anchor(id);
          const got = j.stage.pick(a.x, a.y);
          if (got === id) hits[id]++;
          else other[id] = got;
        }
      }
      return ids.map((id) => ({ id, share: hits[id] / N, other: other[id] ?? null }));
    });
    assert.ok(r.length >= 3, `${name}: labels are shown`);
    // Seen from the back, the balance's spokes sweep across the parts below it. Nothing else may come between a label and its part.
    for (const x of r) {
      const swept = name === 'regulation' && x.other === 'balance';
      assert.ok(swept ? x.share >= 0.6 : x.share === 1, `${name}: the label for ${x.id} touched ${x.other} in ${Math.round((1 - x.share) * 100)}% of moments`);
    }
    await ctx.close();
  }
});

test('P05', 'Labels of the hands follow the hands', async ({ open }) => {
  const { page } = await open();
  await show(page, 'chapter 6');
  const r = await page.evaluate(() => {
    const j = window.journey;
    if (j.mech.snapshot().transport === 'playing') j.togglePlay();
    const at = () => Object.fromEntries(['minuteHand', 'hourHand'].map((id) => [id, j.stage.anchor(id)]));
    const a = at();
    const real = j.mech.snapshot();
    // Show a later time without touching the mechanism: 25 minutes on.
    j.stage.frame({ ...real, q: real.q + 25 * 60 * 5 }, 0);
    const b = at();
    const touched = Object.fromEntries(Object.entries(b).map(([id, p]) => [id, j.stage.pick(p.x, p.y)]));
    return { moved: Math.hypot(a.minuteHand.x - b.minuteHand.x, a.minuteHand.y - b.minuteHand.y), touched };
  });
  assert.ok(r.moved > 100, `the minute hand label moved ${r.moved} px`);
  same(r.touched, { minuteHand: 'minuteHand', hourHand: 'hourHand' }, 'parts touched after 25 minutes');
});

test('P03, P05', 'Zooming in never leaves text on top of the watch without a ground, and there is a way back', async ({ open }) => {
  const { page } = await open();
  const centre = await page.evaluate(() => { const r = window.journey.ui.canvasHost.getBoundingClientRect(); return { x: r.left + r.width * 0.4, y: r.top + r.height / 2 }; });
  const zoomIn = async () => {
    await page.mouse.move(centre.x, centre.y);
    for (let i = 0; i < 8; i++) await page.mouse.wheel(0, -150);
    await page.waitForTimeout(900);
  };
  const opacity = () => page.evaluate(() => +getComputedStyle(window.journey.ui.heroText).opacity);
  assert.equal(await opacity(), 1);
  assert.ok(await page.locator(id('return-view')).isHidden(), 'no way back needed yet');
  await zoomIn();
  assert.equal(await opacity(), 0, 'the opening text steps aside');
  assert.ok(await page.locator(id('hero-action')).isVisible(), 'the main action stays');
  assert.ok(await page.locator(id('disclosure')).isVisible(), 'the scope note stays');
  await click(page, 'return-view');
  await page.waitForTimeout(900);
  assert.equal(await opacity(), 1, 'the opening text is back');
  assert.ok(await page.locator(id('return-view')).isHidden());
  for (const name of Object.keys(VIEWS)) {
    const { page: p, ctx } = await open();
    await show(p, name);
    await p.mouse.move(centre.x, centre.y);
    for (const [dx, dy] of [[0, 0], [260, 120], [-420, -200]]) {
      if (dx) {
        await p.keyboard.down('Shift');
        await p.mouse.move(centre.x, centre.y);
        await p.mouse.down();
        await p.mouse.move(centre.x + dx, centre.y + dy, { steps: 4 });
        await p.mouse.up();
        await p.keyboard.up('Shift');
      } else for (let i = 0; i < 6; i++) await p.mouse.wheel(0, -150);
      await p.waitForTimeout(700);
      const clash = await p.evaluate(() => {
        const { ui } = window.journey;
        const box = (e) => e.getBoundingClientRect();
        const alpha = (e) => +(getComputedStyle(e).backgroundColor.match(/[\d.]+/g)?.[3] ?? 1);
        const hit = (a, b) => a.width > 0 && b.width > 0 && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
        const fixed = { title: ui.sceneTitle, 'scope note': ui.scope, 'return button': ui.back, compass: ui.corner.firstElementChild, panel: ui.panel };
        const labels = [...document.querySelectorAll('.label')];
        const out = [];
        for (const l of labels) for (const [k, e] of Object.entries(fixed)) if (hit(box(l), box(e))) out.push(`${l.dataset.label} over ${k}`);
        for (const k of ['title', 'scope note']) if (alpha(fixed[k]) < 0.7) out.push(`${k} has no ground`);
        return out;
      });
      same(clash, [], `${name}, zoomed and moved by ${dx},${dy}`);
    }
    await ctx.close();
  }
});

// ---- access ----------------------------------------------------------------------------------------------

test('M11, P05, A08', 'The whole journey works with the keyboard alone', async ({ open }) => {
  const { page } = await open();
  /** Press Tab until the control has focus, as a keyboard user would. */
  const tabTo = async (what) => {
    for (let i = 0; i < 160; i++) {
      await page.keyboard.press('Tab');
      const hit = await page.evaluate((t) => document.activeElement?.getAttribute('data-testid') === t, what);
      if (hit) {
        const ring = await page.evaluate(() => { const s = getComputedStyle(document.activeElement); return (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2) || s.boxShadow !== 'none'; });
        assert.ok(ring, `${what} shows focus`);
        return;
      }
    }
    assert.fail(`${what} cannot be reached with Tab`);
  };
  await tabTo('hero-action');
  await page.keyboard.press('Enter');
  assert.ok(await page.evaluate(() => window.journey.p.separated));
  await tabTo('chapter-3');
  await page.keyboard.press('Enter');
  await tabTo('wind');
  await page.keyboard.press('Space');
  near((await snapshot(page)).reserveRatio, 0.6, 0.001, 'wound by keyboard');
  await tabTo('chapter-5');
  await page.keyboard.press('Enter');
  await tabTo('step');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.journey.stepping === null);
  assert.equal((await snapshot(page)).transport, 'inspection');
  await tabTo('hold');
  await page.keyboard.press('Enter');
  assert.notEqual((await snapshot(page)).status, 'running');
  await tabTo('play');
  await page.keyboard.press('Enter');
  await tabTo('chapter-6');
  await page.keyboard.press('Enter');
  await tabTo('menu-rotate');
  await page.keyboard.press('Enter');
  await tabTo('cam-left');
  await page.keyboard.press('Enter');
  assert.ok(await page.evaluate(() => window.journey.stage.director.isDisplaced));
  await page.keyboard.press('Escape');
  await tabTo('reset');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => window.journey.p.chapter), 1);
  // Single-key shortcuts.
  await page.evaluate(() => document.activeElement.blur());
  await page.keyboard.press(']');
  assert.equal(await page.evaluate(() => window.journey.p.chapter), 2);
  await page.keyboard.press('[');
  await page.keyboard.press('Space');
  assert.equal((await snapshot(page)).transport, 'paused');
});

test('M11, A08', 'Dialogs trap focus, close with Escape and give focus back', async ({ open }) => {
  const { page } = await open();
  for (const d of ['evidence', 'glossary', 'settings']) {
    await page.locator(id(`open-${d}`)).focus();
    await page.keyboard.press('Enter');
    assert.ok(await page.locator(`#dialog-${d}`).evaluate((e) => e.open && e.contains(document.activeElement)), `${d} takes focus`);
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute('data-testid')), `open-${d}`);
  }
});

test('M11, A08', 'Controls have names, IDs are unique, text has enough contrast', async ({ open }) => {
  const { page } = await open();
  const problems = [];
  for (const c of [1, 2, 3, 4, 5, 6]) {
    await click(page, `chapter-${c}`);
    for (const tab of ['overview', 'components', 'data']) {
      await click(page, `tab-${tab}`);
      problems.push(
        ...(await page.evaluate((where) => {
          const out = [];
          const visible = (e) => e.checkVisibility() && e.getClientRects().length;
          const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
          for (const i of new Set(ids)) if (ids.filter((x) => x === i).length > 1) out.push(`${where}: duplicate id ${i}`);
          for (const e of document.querySelectorAll('button, a[href], input, [role="img"]')) {
            if (!visible(e)) continue;
            const name = e.getAttribute('aria-label') || e.labels?.[0]?.textContent || e.textContent;
            if (!name?.trim()) out.push(`${where}: unnamed ${e.outerHTML.slice(0, 90)}`);
          }
          const lum = (c) => { const [r, g, b] = c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
          const parse = (s) => s.match(/[\d.]+/g).map(Number);
          // Text in the panel and transport sits on flat dark surfaces; take the lightest of them.
          const base = [41, 50, 59];
          for (const e of document.querySelectorAll('.panel *, .transport *, .chapters *, .top *')) {
            if (!visible(e) || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || e.closest('[disabled], svg, .btn-primary, .seg[aria-pressed="true"]')) continue;
            const st = getComputedStyle(e);
            const [r, g, b, a = 1] = parse(st.color);
            const fg = [r, g, b].map((v, i) => v * a + base[i] * (1 - a));
            const ratio = (lum(fg) + 0.05) / (lum(base) + 0.05);
            const large = parseFloat(st.fontSize) >= 24;
            if (ratio < (large ? 3 : 4.5)) out.push(`${where}: contrast ${ratio.toFixed(2)} "${e.textContent.trim().slice(0, 30)}"`);
          }
          return out;
        }, `ch${c}/${tab}`)),
      );
    }
  }
  same([...new Set(problems)], [], 'no problems');
});

test('M11, A08', 'Screen readers hear events, not every beat; sound is off by default', async ({ open }) => {
  const { page } = await open();
  const n = await page.evaluate(async () => {
    let n = 0;
    const regions = document.querySelectorAll('[aria-live], [role="status"], output');
    const o = new MutationObserver((l) => (n += l.filter((m) => m.target.parentElement?.checkVisibility?.() ?? true).length));
    for (const r of regions) o.observe(r, { childList: true, characterData: true, subtree: true });
    await new Promise((f) => setTimeout(f, 2500));
    return n;
  });
  assert.equal(n, 0, 'no announcements while simply running');
  assert.equal(await page.evaluate(() => window.journey.prefs.sound), false);
  await click(page, 'chapter-3');
  assert.match(await text(page, 'live'), /Chapter 3 of 6/);
});

test('P06, M11', 'Reduced motion: views change at once and steps do not animate', async ({ open }) => {
  const { page } = await open({ reducedMotion: 'reduce' });
  assert.ok(await page.evaluate(() => window.journey.prefs.reducedMotion), 'follows the system setting');
  await click(page, 'chapter-4');
  await frames(page, 2);
  assert.equal(await page.evaluate(() => window.journey.stage.travelling), false);
  await click(page, 'chapter-5');
  const a = await snapshot(page);
  await click(page, 'step');
  const b = await snapshot(page);
  assert.equal(await page.evaluate(() => window.journey.stepping), null);
  assert.ok(b.cycle + b.u > a.cycle + a.u && b.transport === 'inspection');
});

// ---- narrow and touch ---------------------------------------------------------------------------------------

for (const [w, h] of [[320, 568], [320, 640], [390, 667], [390, 844], [598, 636], [667, 375], [844, 390], [768, 1024], [932, 430], [1024, 640], [1366, 680]])
  test('P06, P05', `${w} × ${h}: no sideways scrolling, controls and scope note stay on screen and uncovered`, async ({ open }) => {
    const { page } = await open({ viewport: { width: w, height: h }, hasTouch: w < 900 });
    for (const c of [1, 2, 3, 4, 5, 6]) {
      await page.locator(id(`chapter-${c}`))[w < 900 ? 'tap' : 'click']();
      await frames(page);
      const r = await page.evaluate(() => {
        const box = (t) => { const b = document.querySelector(`[data-testid="${t}"]`).getBoundingClientRect(); return { t, l: b.left, r: b.right, top: b.top, b: b.bottom, w: b.width, h: b.height }; };
        const panel = document.querySelector('#panel-body');
        /** Words and frames in the picture that run over its button or its scope note. */
        const covered = () => {
          const { scene, scope, heroAction, insetFrame } = window.journey.ui;
          const of = (n) => { const g = document.createRange(); g.selectNodeContents(n); return g.getBoundingClientRect(); };
          const keep = [heroAction.getBoundingClientRect(), of(scope.querySelector('.scope-main') ?? scope)].filter((b) => b.width > 0);
          const hit = (a) => a.width > 1 && keep.some((b) => a.left < b.right && a.right > b.left && a.top < b.bottom - 1 && a.bottom > b.top + 1);
          const out = hit(insetFrame.getBoundingClientRect()) ? ['linked view'] : [];
          const walk = document.createTreeWalker(scene, NodeFilter.SHOW_TEXT);
          for (let n; (n = walk.nextNode()); ) {
            const e = n.parentElement;
            if (!n.textContent.trim() || heroAction.contains(e) || scope.contains(e) || e.closest('[hidden], svg, .sr-only') || !e.offsetParent) continue;
            if (hit(of(n))) out.push(n.textContent.trim());
          }
          return out;
        };
        return {
          overflow: document.documentElement.scrollWidth - innerWidth,
          panelOverflow: panel.scrollWidth - panel.clientWidth,
          panelH: panel.clientHeight,
          covered: covered(),
          controls: ['play', 'prev', 'next', 'reset', 'speed-0.1', 'speed-1', 'disclosure', 'indicated-time', 'reserve', 'open-evidence'].map(box),
        };
      });
      assert.ok(r.overflow <= 0, `chapter ${c}: page is ${r.overflow}px too wide`);
      assert.ok(r.panelOverflow <= 1, `chapter ${c}: panel is ${r.panelOverflow}px too wide`);
      same(r.covered, [], `chapter ${c}: covers the button or the scope note`);
      assert.ok(r.panelH > 90, `chapter ${c}: reading panel only ${r.panelH}px high`);
      for (const b of r.controls) {
        assert.ok(b.l >= -0.5 && b.r <= w + 0.5 && b.top >= -0.5 && b.b <= h + 0.5, `chapter ${c}: ${b.t} is off screen (${JSON.stringify(b)})`);
        if (!['disclosure', 'indicated-time', 'reserve'].includes(b.t)) assert.ok(b.w >= 24 && b.h >= 24, `${b.t} target ${b.w}×${b.h}`);
      }
    }
  });

test('P05', 'Touch: wind, step and hold with taps', async ({ open }) => {
  const { page } = await open({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await page.locator(id('chapter-3')).tap();
  await page.locator(id('wind')).tap();
  near((await snapshot(page)).reserveRatio, 0.6, 0.001, 'wound');
  await page.locator(id('chapter-5')).tap();
  await page.locator(id('step')).tap();
  await page.waitForFunction(() => window.journey.stepping === null);
  await page.locator(id('hold')).tap();
  assert.notEqual((await snapshot(page)).status, 'running');
});

// ---- failure paths -------------------------------------------------------------------------------------------

const assertDiagrams = async (page, why) => {
  for (const c of [1, 2, 3, 4, 5, 6]) {
    await click(page, `chapter-${c}`);
    const svg = page.locator('.diagram-host svg');
    await svg.waitFor({ state: 'visible', timeout: 3000 });
    const b = await svg.boundingBox();
    assert.ok(b.width > 120 && b.height > 120, `${why}: chapter ${c} diagram is ${b.width}×${b.height}`);
    assert.ok((await svg.getAttribute('aria-label')).length > 10);
    assert.ok(await page.locator(id('disclosure')).isVisible());
  }
  const a = await snapshot(page);
  await page.waitForTimeout(600);
  assert.ok((await snapshot(page)).releases > a.releases, `${why}: the model keeps running`);
};

test('P06', 'Without WebGL the journey runs on live diagrams', async ({ open }) => {
  const { page } = await open({
    init: () => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : get.call(this, t, ...a); };
    },
  });
  await page.getByText('3D graphics are not available here').first().waitFor({ state: 'visible' });
  await assertDiagrams(page, 'no WebGL');
  await click(page, 'chapter-5');
  await click(page, 'step');
  await page.waitForFunction(() => window.journey.stepping === null);
  assert.match(await text(page, 'phase-title'), /done$/);
});

test('P06', 'Losing the graphics context switches to diagrams, and 3D can be brought back', async ({ open }) => {
  const { page, expectErrors } = await open();
  expectErrors();
  await page.evaluate(() => window.journey.stage.renderer.getContext().getExtension('WEBGL_lose_context').loseContext());
  await page.getByText('The 3D view stopped responding').first().waitFor({ state: 'visible' });
  const before = await snapshot(page);
  await assertDiagrams(page, 'context lost');
  await click(page, 'notice-action');
  await page.waitForFunction(() => !!window.journey.stage && !window.journey.usingDiagram, null, { timeout: 30_000 });
  await frames(page, 4);
  assert.ok(await page.locator('canvas').isVisible());
  assert.ok((await snapshot(page)).releases > before.releases, 'state carried over');
});

test('P06', 'If the 3D code cannot be loaded, diagrams appear and retry works', async ({ open }) => {
  const { page, expectErrors } = await open({ route: (p) => p.route(/stage-.*\.js/, (r) => r.abort()) });
  expectErrors();
  await page.getByText('The 3D view could not be loaded').first().waitFor({ state: 'visible' });
  await assertDiagrams(page, 'load failure');
  await page.unroute(/stage-.*\.js/);
  await click(page, 'notice-action');
  await page.waitForFunction(() => !!window.journey?.stage && !window.journey.usingDiagram, null, { timeout: 30_000 });
});

test('P06, P05', 'Diagrams can be chosen in settings, and the choice is remembered', async ({ open }) => {
  const { page } = await open();
  await click(page, 'open-settings');
  await page.locator(id('set-diagram')).check();
  await page.keyboard.press('Escape');
  await page.locator('.diagram-host svg').waitFor({ state: 'visible' });
  await page.reload();
  await page.waitForFunction(() => window.journey?.ready);
  await page.locator('.diagram-host svg').waitFor({ state: 'visible' });
  await click(page, 'open-settings');
  await page.locator(id('set-diagram')).uncheck();
  await page.waitForFunction(() => !!window.journey.stage && !window.journey.usingDiagram, null, { timeout: 30_000 });
});

test('P06', 'Without scripts, a written summary remains', async ({ open }) => {
  const { page } = await open({ javaScriptEnabled: false, ready: false });
  const body = await page.locator('body').innerText();
  for (const w of [/spring/i, /escap/i, /balance/i, /ETA 6497-1/]) assert.match(body, w);
});

test('D03, P07', 'Nothing is fetched from another server', async ({ open }) => {
  const asked = [];
  const { page } = await open({ route: async (p) => p.on('request', (r) => asked.push(r.url())) });
  const home = new URL(page.url()).origin;
  for (const c of [2, 3, 4, 5, 6]) await click(page, `chapter-${c}`);
  await click(page, 'open-evidence');
  const away = asked.filter((u) => !u.startsWith(home) && !/^(data|blob):/.test(u));
  assert.ok(asked.length > 3);
  same(away, [], 'requests to other servers');
});

// ---- run ---------------------------------------------------------------------------------------------------------

const filter = process.argv[2]?.toLowerCase();
const server = await serveBuild();
const browser = await launch();
const results = [];
for (const t of tests) {
  if (filter && !`${t.ids} ${t.name}`.toLowerCase().includes(filter)) continue;
  const opened = [];
  const started = Date.now();
  let error = null;
  try {
    await t.run({
      open: async (o) => {
        const x = await open(browser, server.url, o);
        opened.push({ ...x, strict: true });
        const own = opened.at(-1);
        return { ...x, expectErrors: () => (own.strict = false) };
      },
    });
    for (const o of opened) if (o.strict) assert.deepEqual(o.errors, [], 'no console errors');
  } catch (e) {
    error = e.message.split('\n').slice(0, 12).join('\n');
  }
  for (const o of opened) await o.ctx.close();
  results.push({ ids: t.ids, name: t.name, pass: !error, ms: Date.now() - started, ...(error ? { error } : {}) });
  console.log(`${error ? 'FAIL' : 'pass'}  ${t.ids}  ${t.name}${error ? `\n      ${error.replaceAll('\n', '\n      ')}` : ''}`);
}

const passed = results.filter((r) => r.pass).length;
console.log(`\n${passed} of ${results.length} passed`);
if (!filter) {
  const page = await browser.newPage();
  mkdirSync(DOCS, { recursive: true });
  writeFileSync(`${DOCS}browser-tests.json`, `${JSON.stringify({ environment: await environment(page), passed, total: results.length, results }, null, 2)}\n`);
}
await browser.close();
await server.close();
process.exit(passed === results.length ? 0 : 1);
