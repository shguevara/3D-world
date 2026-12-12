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
    '\nreturn {resonance,Journey,home,spatialMap,scores,packedArchitecture};})()',
);
const { resonance, Journey, home, spatialMap, scores, packedArchitecture } = api;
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
const direct = points.map((a) => a[0].near),
  lateral = points.map((a) => a[0].lateral),
  vault = points.map((a) => a[7].high);
console.log('Spatial gains', { direct, lateral, vault });
assert.ok(direct[1] > direct[0] * 10);
assert.ok(lateral[1] > 0 && lateral[2] < 0);
assert.ok(vault[3] > vault[0]);
console.log('Score, geometry, journey, retargeting and spatial checks passed.');
