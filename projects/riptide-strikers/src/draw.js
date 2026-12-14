export const ink = '#051934',
  white = '#fff',
  yellow = '#ffdf16',
  aqua = '#39f9ff'
export const tau = Math.PI * 2
export const sx = (x, y) => 800 + x * (1 + y * 0.000228)
export const sy = (y) => 498 + y * 0.74
export const proj = (x, y, z = 0) => [sx(x, y), sy(y) - z]
export function path(c, a, close = false) {
  c.beginPath()
  c.moveTo(a[0], a[1])
  for (let i = 2; i < a.length; i += 2) c.lineTo(a[i], a[i + 1])
  if (close) c.closePath()
}
export function poly(c, col, ...a) {
  path(c, a, true)
  c.fillStyle = col
  c.fill()
}
export function line(c, col, w, ...a) {
  path(c, a)
  c.strokeStyle = col
  c.lineWidth = w
  c.stroke()
}
export function oval(c, col, x, y, r, h = r) {
  c.fillStyle = col
  c.beginPath()
  c.ellipse(x, y, Math.max(0.01, r), Math.max(0.01, h), 0, 0, tau)
  c.fill()
}
export function box(c, col, x, y, w, h, slant = 0) {
  poly(c, col, x + slant, y, x + w + slant, y, x + w - slant, y + h, x - slant, y + h)
}
export function ramp(c, x, y, x2, y2, ...stops) {
  const grad = c.createLinearGradient(x, y, x2, y2)
  stops.forEach((col, i) => grad.addColorStop(i / (stops.length - 1), col))
  return grad
}
export function text(
  c,
  str,
  x,
  y,
  size,
  color = white,
  align = 'center',
  skew = -0.14,
  border = 0,
  body = false
) {
  c.save()
  c.translate(x, y)
  c.transform(1, 0, skew, 1, 0, 0)
  c.textAlign = align
  c.textBaseline = 'middle'
  c.font = body ? '700 ' + size + 'px Barlow' : '900 ' + size + 'px Impacto'
  c.lineJoin = 'round'
  if (border) {
    c.strokeStyle = ink
    c.lineWidth = border
    c.strokeText(str, 0, 0)
  }
  c.fillStyle = color
  c.fillText(str, 0, 0)
  c.restore()
}
export function spark(c, x, y, r, col = white) {
  poly(
    c,
    col,
    x - r,
    y,
    x - r * 0.19,
    y - r * 0.2,
    x,
    y - r * 1.3,
    x + r * 0.21,
    y - r * 0.21,
    x + r,
    y,
    x + r * 0.21,
    y + r * 0.21,
    x,
    y + r * 1.3,
    x - r * 0.2,
    y + r * 0.2
  )
}
export function buffer(w, h) {
  const b = document.createElement('canvas')
  b.width = w
  b.height = h
  return b.getContext('2d')
}
export function face(c, heads, id, x, y, w) {
  // Atlas names are stable even where ponytails extend beyond a nominal cell.
  const [a, b, u, v] = [
    [0, 0, 442, 441],
    [443, 0, 454, 444],
    [901, 0, 417, 441],
    [1323, 0, 451, 442],
    [0, 452, 444, 435],
    [444, 452, 443, 435],
    [887, 445, 444, 442],
    [1331, 447, 443, 440]
  ][id]
  c.drawImage(heads, a, b, u, v, x - w * 0.5, y - (w * v) / u, w, (w * v) / u)
}
