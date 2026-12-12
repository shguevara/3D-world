import { test } from 'node:test'
import assert from 'node:assert/strict'
import { running, display, winding, axes, flank } from '../src/layout.js'
import { angles } from '../src/movement.js'
test('M10 · synthetic centres, phase, constant backlash and face clearance', () => {
  for (const { driver, driven, wheel: w, pinion: p, module: m } of [...running, ...display, winding]) {
    const [x, y] = axes[driver],
      [X, Y] = axes[driven]
    assert.ok(Math.abs(Math.hypot(x - X, y - Y) - (w.r + p.r)) < 1e-9)
    assert.ok(Math.abs(p.phase - w.phase - Math.PI - Math.PI / p.n) < 1e-9)
    assert.ok(Math.abs(w.r / p.r - w.n / p.n) < 1e-9)
    if (driver !== 'ratchet')
      for (const t of [0, 0.25, 0.9, 1, 12.7, 7723]) {
        const a = angles(t)
        assert.ok(Math.abs(a[driver] * w.n + a[driven] * p.n) < 1e-7)
      }
    // Sweep a full tooth pitch and check sampled flank edges against the
    // opposing polygon's radial boundary in the normalised mesh plane.
    for (let i = 0; i <= 160; i++) {
      const tooth = i / 160
      for (const [f, g, u, v] of [
        [w, p, tooth, 0.5 - tooth],
        [p, w, 0.5 - tooth, tooth],
      ]) {
        const edge = ([k, h], j) => {
          const a = (2 * Math.PI * (j + k + u)) / f.n
          return [(f.r + h * m) * Math.cos(a), (f.r + h * m) * Math.sin(a)]
        }
        for (let j = -2; j <= 2; j++)
          for (let h = 0; h < flank.length; h++) {
            const a = edge(flank[h], j),
              b = edge(flank[h + 1] || [0.5, -0.94], j)
            for (let k = 0; k < 10; k++) {
              const x = f.r + g.r - a[0] - ((b[0] - a[0]) * k) / 10,
                y = -a[1] - ((b[1] - a[1]) * k) / 10
              const r = Math.hypot(x, y)
              if (r > g.r + 0.72 * m) continue
              const t = (Math.atan2(y, x) * g.n) / (2 * Math.PI) - v
              const s = t - Math.round(t)
              const l = flank.findLastIndex((z) => z[0] <= s)
              const boundary = (z) => {
                const angle = ((z[0] - s) * 2 * Math.PI) / g.n
                return [(g.r + m * z[1]) * Math.cos(angle), (g.r + m * z[1]) * Math.sin(angle)]
              }
              const c = boundary(flank[l]),
                d = boundary(flank[l + 1] || [0.5, -0.94])
              const opposed = c[0] - (c[1] * (d[0] - c[0])) / (d[1] - c[1])
              assert.ok(r >= opposed - 1e-10, driver + ' ' + driven + ' overlap ' + (opposed - r) / m)
            }
          }
      }
    }
  }
})
