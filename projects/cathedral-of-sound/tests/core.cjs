// Run with Node.js from any directory. No dependencies or audio hardware required.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const scripts = ['resonance', 'architecture', 'sound'].map((name) =>
  fs.readFileSync(path.join(__dirname, '..', 'src', name + '.js'), 'utf8'),
);
const api = vm.runInThisContext(
  '(()=>{' +
    scripts.join('\n') +
    '\nreturn {resonance,Journey,home,spatialMap,scores,packedArchitecture,PlaybackClock,choirNote,articulation};})()',
);
const { resonance, Journey, home, spatialMap, scores, packedArchitecture } = api;
const { PlaybackClock, choirNote, articulation } = api;
const nearTime = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, `${a} != ${b}`);
// Exercise changing frame cadence, dropped frames and a device that
// advances more slowly than real time. Only the device drives the notes.
const clock = new PlaybackClock(),
  playback = new Journey();
const ctx = { state: 'running', currentTime: 0, baseLatency: 0.012, outputLatency: 0.043 };
clock.elapsed(0, ctx);
playback.select(1);
let now = 0;
for (let frame = 0; frame < 24000; frame++) {
  const dt = [7, 33, 16, 80, 18, 325][frame % 6];
  now += dt;
  ctx.currentTime += 0.00082 * dt;
  playback.advance(clock.elapsed(now, ctx), 1, clock.wallDelta);
  nearTime(playback.times[1], 57 + ctx.currentTime);
  if (now < 20000) assert.ok(playback.morph);
  else assert.equal(playback.morph, null);
}
nearTime(clock.presentationOffset(ctx, now, 0.016), -0.039);
ctx.getOutputTimestamp = () => ({ contextTime: ctx.currentTime - 0.082, performanceTime: now - 20 });
nearTime(clock.presentationOffset(ctx, now, 0.016), -0.046);
ctx.getOutputTimestamp = () => ({ contextTime: 0, performanceTime: 0 });
nearTime(clock.presentationOffset(ctx, now, 0.016), -0.039);
clock.reset(now + 90000);
ctx.currentTime += 90;
nearTime(clock.elapsed(now + 90000, ctx), 0);
ctx.state = 'suspended';
nearTime(clock.elapsed(now + 90050, ctx), 0.05);
nearTime(clock.presentationOffset(ctx, now + 90050, 0.016), 0);
for (let i = 0; i < 8; i++) {
  const { onset, strength } = choirNote(i, 105);
  assert.ok(strength > 0);
  assert.equal(choirNote(i, onset - 0.001).onset, onset - 15);
  nearTime(resonance(0, onset).notes[4 * i + 2], 0);
  nearTime(resonance(0, onset + 0.048).notes[4 * i + 2], strength);
  nearTime(resonance(0, onset + 4).notes[4 * i + 2], 0);
  assert.ok(articulation(-0.001) === 0 && articulation(0.16) < articulation(0.048));
}
const seekTest = new Journey();
seekTest.seek(56.8);
const directField = seekTest.fields()[0].notes;
seekTest.seek(177.1);
seekTest.seek(56.8);
assert.deepEqual(seekTest.fields()[0].notes, directField);
assert.equal(seekTest.fields(-0.08)[0].notes[2], 0);
assert.ok(seekTest.fields()[0].notes[2] > 0.7);
console.log('Playback clock, attack, release, presentation offset and seek checks passed.');
const j = new Journey();
assert.equal(j.target, 0);
assert.equal(j.fields()[0].phase, 1);
assert.equal(scores.length, 5);
assert.equal(home().y, 1.68);
const gates = [0, 25, 65, 115, 145];
let bytes = 0;
for (let i = 0; i < 5; i++) {
  for (const [phase, t] of gates.entries()) {
    assert.equal(resonance(i, t).phase, phase);
    assert.equal(resonance(i, 180 + t).phase, phase);
    if (t) assert.equal(resonance(i, t - 0.001).phase, phase - 1);
  }
  for (let k = 0; k <= 3600; k++) {
    const f = resonance(i, k / 10);
    if (i === 0) assert.ok(f.notes.every(Number.isFinite));
    else assert.equal(f.notes, undefined);
    assert.ok(f.voices.every(Number.isFinite));
    assert.ok(f.energy > 0 && f.energy < 1);
    if (f.phase === 3) {
      assert.equal(f.sync, 1);
      assert.equal(f.bloom, 1);
      for (let n = 1; n < 8; n++) assert.equal(f.voices[n * 4 + 1], f.voices[1]);
    }
  }
  assert.notDeepEqual(resonance(i, 57).voices, resonance(i, 237).voices);
  const { vertices, indices } = packedArchitecture(i);
  assert.ok(vertices.every(Number.isFinite));
  const total = vertices.length / 12;
  let top = 0;
  for (let n = 1; n < vertices.length; n += 12) top = Math.max(top, vertices[n]);
  assert.ok(top >= 150 && top <= 200);
  const mem = vertices.byteLength + indices.reduce((s, a) => s + a.byteLength, 0);
  bytes += mem;
  for (const a of indices) assert.ok(a.every((index) => index < total));
  console.log(scores[i].name, {
    vertices: total,
    top,
    bytes: mem,
    triangles: indices[2].length / 3,
    lines: (indices[0].length + indices[1].length) / 2,
    lowLines: indices[4].length / 2,
  });
}
console.log('All buffers in bytes', bytes);
const order = [j.target];
j.auto = true;
for (let n = 0; n < 1800 * 10; n++) {
  j.advance(0.1);
  if (order.at(-1) !== j.target) order.push(j.target);
  assert.ok(Math.abs(j.weights.reduce((a, b) => a + b) - 1) < 1e-6);
}
assert.ok(order.length >= 15);
order.forEach((v, i) => assert.equal(v, i % 5));
console.log('Thirty simulated minutes', order.join(' '));
const m = new Journey();
m.auto = true;
for (let n = 0; n < 100; n++) {
  const before = m.weights.slice();
  m.select((n + 1) % 5);
  assert.deepEqual(m.weights, before);
  assert.ok(!m.auto);
  m.advance(0.75);
  assert.ok(m.weights.every((w) => w >= 0 && w <= 1));
}
m.advance(19.24);
assert.ok(m.morph);
m.advance(0.02);
assert.equal(m.morph, null);
assert.equal(m.weights[m.target], 1);
const base = home();
const near = { ...base, x: 28, z: 65 },
  turned = { ...near, yaw: Math.PI };
const points = [base, near, turned, { ...base, x: 0, z: -27 }].map((p) => spatialMap(p, scores[0]));
assert.ok(points[0][0].columnPan / points[0][0].direct > 0.36);
assert.ok(points[0][6].columnPan / points[0][6].direct < -0.36);
const direct = points.map((a) => a[0].near),
  lateral = points.map((a) => a[0].lateral),
  vault = points.map((a) => a[7].high);
console.log('Spatial gains', { direct, lateral, vault });
assert.ok(direct[1] > direct[0] * 10);
assert.ok(lateral[1] > 0 && lateral[2] < 0);
assert.ok(vault[3] > vault[0]);
console.log('Score, geometry, journey, retargeting and spatial checks passed.');
