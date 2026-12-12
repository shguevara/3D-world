import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const TAU = Math.PI * 2,
  rad = Math.PI / 180
export const { sin, cos, sqrt, hypot, atan2, PI } = Math
export function group(parent, x = 0, y = 0, z = 0, id = '') {
  const g = new T.Group()
  g.position.set(x, y, z)
  g.name = id
  parent.add(g)
  return g
}
export function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, mat)
  m.position.set(x, y, z)
  parent.add(m)
  return m
}
export function lathe(g, mat, profile, x = 0, y = 0, z = 0, n = 128) {
  const geo = new T.LatheGeometry(
    profile.map(([r, h]) => new T.Vector2(r, h)),
    n
  )
  return mesh(g, geo.rotateX(PI / 2), mat, x, y, z)
}
export function disc(g, mat, r, d, x, y, z, b = Math.min(0.01, d / 4), n = 64) {
  const h = d / 2
  return lathe(
    g,
    mat,
    [
      [0, -h],
      [r - b, -h],
      [r, -h + b],
      [r, h - b],
      [r - b, h],
      [0, h],
    ],
    x,
    y,
    z,
    n
  )
}
export function ring(g, mat, r, w, d, x, y, z, b = Math.min(0.01, d / 4, w / 4), n = 96) {
  const h = d / 2,
    i = r - w
  return lathe(
    g,
    mat,
    [
      [i, -h + b],
      [i + b, -h],
      [r - b, -h],
      [r, -h + b],
      [r, h - b],
      [r - b, h],
      [i + b, h],
      [i, h - b],
      [i, -h + b],
    ],
    x,
    y,
    z,
    n
  )
}
export function bead(g, mat, r, w, x = 0, y = 0, z = 0, n = 96) {
  return mesh(g, new T.TorusGeometry(r, w, 8, n), mat, x, y, z)
}
export function shape(g, mat, points, d, z, b = 0.005) {
  const path = points.isShape ? points : new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
  const geo = new T.ExtrudeGeometry(path, {
    depth: d,
    bevelEnabled: b > 0,
    bevelSegments: 2,
    bevelThickness: b,
    bevelSize: b,
    curveSegments: 12,
  })
  return mesh(g, geo, mat, 0, 0, z - d / 2)
}
export function pipe(g, mat, points, r, n = 32) {
  const path = new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v)))
  return mesh(g, new T.TubeGeometry(path, n, r, 8, false), mat)
}
// A parametric skin. Duplicate the seam for UVs, then join the normals.
export function surface(cols, rows, fn, wrap = true) {
  const geo = new T.BufferGeometry(),
    p = [],
    uv = [],
    ix = []
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const k = j * (cols + 1) + i
      p.push(...fn(i / cols, j / rows, i, j))
      uv.push(i / cols, j / rows)
      if (i < cols && j < rows) ix.push(k, k + 1, k + cols + 1, k + 1, k + cols + 2, k + cols + 1)
    }
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(ix)
  geo.computeVertexNormals()
  if (wrap) {
    const n = geo.getAttribute('normal')
    for (let j = 0; j <= rows; j++) {
      const k = j * (cols + 1)
      const v = new T.Vector3()
        .fromBufferAttribute(n, k)
        .add(new T.Vector3().fromBufferAttribute(n, k + cols))
        .normalize()
      n.setXYZ(k, ...v)
      n.setXYZ(k + cols, ...v)
    }
  }
  return geo
}
// Batch rigid decorations sharing a finish. Moving pivots stay distinct.
export function polish(g) {
  const batches = new Map()
  g.updateWorldMatrix(true, true)
  const inverse = g.matrixWorld.clone().invert()
  g.traverse((child) => {
    if (!child.isMesh) return
    const m = child.material
    if (!batches.has(m)) batches.set(m, [])
    const geo = child.geometry.clone()
    if (!geo.index) geo.setIndex(Array.from({ length: geo.getAttribute('position').count }, (_, i) => i))
    geo.applyMatrix4(inverse.clone().multiply(child.matrixWorld))
    batches.get(m).push(geo)
  })
  g.clear()
  for (const [mat, geos] of batches) mesh(g, mergeGeometries(geos), mat)
  return g
}
export function canvas(size, h = size) {
  const c = document.createElement('canvas')
  c.width = size
  c.height = h
  return c.getContext('2d')
}
export function texture(ctx, color = true) {
  const t = new T.CanvasTexture(ctx.canvas)
  if (color) t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 4
  return t
}
export function random(seed = 98409) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
}
export const metal = (color, roughness = 0.27, metalness = 1, spec = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, ...spec })
export function finishes() {
  const rand = random()
  const c = canvas(512)
  for (let y = 0; y < 512; y++) {
    const v = 120 + rand() * 16
    c.fillStyle = 'rgb(' + [v, v, v] + ')'
    c.fillRect(0, y, 512, 1)
    for (let i = 0; i < 35; i++) {
      c.fillStyle = rand() > 0.5 ? '#ffffff17' : '#00000018'
      c.fillRect(rand() * 512, y, rand() * 32, 1)
    }
  }
  const brush = texture(c, false)
  brush.repeat.set(2, 1)
  const steel = metal(0xd2d5d9, 0.099),
    gold = metal(0xffc262, 0.26, 0.94)
  return {
    steel,
    gold,
    nickel: metal(0xd3d9df, 0.29, 0.93, { bumpMap: brush, bumpScale: 0.024 }),
    satin: metal(0xa5acb4, 0.36, 0.91, { bumpMap: brush, bumpScale: 0.009 }),
    bright: metal(0xffdf93, 0.17, 0.92),
    brass: metal(0xd59545, 0.36, 0.86),
    bronze: metal(0x9e622d, 0.35, 0.95),
    dark: metal(0x323942, 0.35, 0.84),
    shadow: metal(0x141217, 0.64, 0.3),
    blue: metal(0x116091, 0.22, 0.91),
    aqua: metal(0x68c7f1, 0.22, 0.87),
    ruby: metal(0xcd134c, 0.19, 0.56),
    wine: metal(0x62132a, 0.26, 0.8),
    ink: metal(0x081524, 0.3, 0.7),
  }
}
// Equirectangular floating-point studio. Angular soft boxes produce distinct
// long reflections on the rolled bezel, ribbed crown and chamfered bridges.
export function studio() {
  const w = 512,
    h = w / 2,
    data = new Float32Array(w * h * 4)
  const cards = [
    // azimuth, elevation, width, height, feather, radiance
    [-1, 0.54, 0.42, 1.19, 0.035, [4.8, 3.91, 3.0]],
    [-1.34, 0.5, 0.075, 1.45, 0.012, [9, 5.8, 2.9]],
    [-2.25, 0.24, 0.52, 1.7, 0.12, [2.16, 1.35, 0.82]],
    [2.68, 0.6, 0.27, 1.68, 0.04, [2.7, 3.4, 4.4]],
    [1.14, 0.46, 0.51, 1.16, 0.1, [2.2, 2.8, 3.6]],
    [0.74, 0.27, 0.042, 1.36, 0.012, [6.0, 6.7, 7]],
    [0.04, 1.25, 3.92, 0.23, 0.032, [2.7, 3.3, 4.3]],
    [-0.12, 0.16, 0.38, 0.11, 0.045, [0.69, 0.76, 0.87]],
    [0.26, -0.57, 1.41, 0.141, 0.028, [2.3, 1.8, 1.32]],
    [-0.52, -1.18, 3.43, 0.11, 0.035, [1.58, 1.14, 0.98]],
    [-2.9, -0.46, 1.2, 0.064, 0.012, [6.8, 4.7, 2.9]],
    [1.74, -0.6, 0.154, 1.17, 0.03, [3.5, 2.17, 1.65]],
  ]
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const a = (x / w - 0.75) * TAU,
        e = (y / h - 0.5) * PI,
        k = (y * w + x) * 4
      const base = 0.008 + 0.012 * (1 + sin(2 * e + 0.8)) + 0.005 * sin(a * 7 + e * 2)
      data[k] = base * 1.13
      data[k + 1] = base
      data[k + 2] = base * 0.94
      data[k + 3] = 1
      for (const [u, v, s, t, b, l] of cards) {
        let dx = a - u
        dx -= Math.round(dx / TAU) * TAU
        const d = Math.max(Math.abs(dx) - s / 2, Math.abs(e - v) - t / 2)
        if (d > b) continue
        const f = Math.min(1, (1 - d / b) * 0.5) * (0.675 + (1.04 * (e - v)) / t)
        for (let i = 0; i < 3; i++) data[k + i] += l[i] * f
      }
    }
  const hdr = new T.DataTexture(data, w, h, T.RGBAFormat, T.FloatType)
  hdr.mapping = T.EquirectangularReflectionMapping
  hdr.needsUpdate = true
  return hdr
}
export function screw(g, m, x, y, z, r = 0.078, a = 0.4) {
  const s = group(g, x, y, z)
  const n = r < 0.04 ? 12 : 28
  disc(s, m.dark, r * 1.16, 0.019, 0, 0, 0, 0.004, n)
  ring(s, m.steel, r * 1.16, 0.013, 0.016, 0, 0, 0.006, 0.003, n)
  disc(s, m.blue, r, 0.032, 0, 0, 0.014, 0.008, n)
  mesh(s, new T.BoxGeometry(1.74 * r, 0.21 * r, 0.003), m.ink, 0, 0, 0.031).rotation.z = a
}
export function jewel(g, m, x, y, z, r = 0.084) {
  ring(g, m.bright, r * 1.23, 0.3 * r, 0.014, x, y, z, 0.004, 40)
  disc(g, m.wine, r, 0.015, x, y, z, 0.004, 32)
  ring(g, m.ruby, r * 0.91, 0.55 * r, 0.024, x, y, z + 0.005, 0.008, 36)
  disc(g, m.steel, r * 0.31, 0.021, x, y, z + 0.011, 0.006, 24)
}
