// A soft, shallow-focus workbench. Render once beneath the transparent WebGL stage.
import { random } from './craft.js'
export function backdrop(canvas) {
  const w = (canvas.width = 1800),
    h = (canvas.height = 800),
    c = canvas.getContext('2d')
  const rand = random(14)
  c.fillStyle = '#080b0e'
  c.fillRect(0, 0, w, h)
  function light(x, y, rx, ry, color) {
    c.save()
    c.translate(x, y)
    c.scale(rx, ry)
    const gradient = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    gradient.addColorStop(0, color)
    gradient.addColorStop(1, color.slice(0, 7) + '00')
    c.fillStyle = gradient
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  light(533, 306, 587, 696, '#6f554043')
  light(1078, 292, 407, 598, '#2959795a')
  light(772, 457, 440, 600, '#311b0eda')
  light(275, 624, 471, 287, '#6555533a')
  light(555, 190, 197, 293, '#ed9e4c29')
  light(567, 722, 400, 123, '#be917e82')
  light(1153, 629, 400, 160, '#414e6133')
  c.save()
  c.filter = 'blur(19px)'
  for (let i = 0; i < 220; i++) {
    const x = rand() * 1300,
      y = rand() * h
    light(x, y, 55, 48, rand() > 0.5 ? '#a5866d12' : '#02050c32')
  }
  c.restore()
  // A grazing strip of warm illumination reveals grain near the foreground.
  const img = c.getImageData(0, 0, w, h)
  const grid = Float32Array.from({ length: 512 * 512 }, rand)
  function noise(x, y) {
    const i = Math.floor(x),
      j = Math.floor(y)
    const k = x - i,
      l = y - j
    const g = (u, v) => grid[((i + u) & 511) + 512 * ((j + v) & 511)]
    return (g(0, 0) * (1 - k) + g(1, 0) * k) * (1 - l) + (g(0, 1) * (1 - k) + g(1, 1) * k) * l
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const k = 4 * (y * w + x),
        grain = (rand() + rand() - 1) * 4
      let surface = 0
      if (y > 570 && x < 1360) {
        const depth = (y - 570) / 230,
          spot = Math.exp(-(((x - 531) / 315) ** 2))
        const f = (0.8 + depth) ** 3
        const v = noise(x / 65, y / 18) * 18 + noise(x / 21, y / 8) * 26 + noise(x / 8, y / 4) * 31
        const tooth =
          noise((x * f) / 25, (y * f) / 12) * 51 + noise((x * f) / 15, (y * f) / 8) * 58 + rand() * 22
        const seam = Math.exp(-(((x + 2.4 * y - 2120) / 26) ** 2))
        surface =
          (v - 8 + spot * 71 - seam * 104 + (tooth - 54) * depth ** 2.7) *
          depth ** 2.25 *
          (spot + 0.32) *
          Math.min(1, Math.max(0, 1 - (x - 618) / 536))
      }
      for (let d = 0; d < 3; d++) img.data[k + d] += grain + surface * [1, 0.66, 0.44][d]
    }
  c.putImageData(img, 0, 0)
  light(745, 781, 413, 125, '#020408f8')
  light(122, 753, 375, 169, '#05080c90')
  light(1170, 798, 385, 259, '#030608a8')
}
