import * as T from 'three'
import { RigidPass } from './render.js'
import { group, finishes, studio, PI } from './craft.js'
import { machine } from './machine.js'
import { exterior } from './watch.js'

export const layers = {
  case: ['case', 'strap'],
  crown: ['crown'],
  face: ['dial', 'hands'],
  plate: ['plate'],
  bridges: ['bridges'],
  energy: ['barrel', 'arbor'],
  wind: ['ratchet', 'crownWheel', 'stem', 'click', 'clickSpring'],
  train: ['centre', 'third', 'fourth'],
  regulator: ['escape', 'fork', 'balance', 'hairspring'],
  display: ['cannon', 'intermediate', 'hourWheel'],
}
const presets = [
  ['case', 'crown', 'face'],
  ['case', 'crown', 'plate', 'energy', 'wind', 'train', 'regulator', 'display', 'bridges'],
  ['energy', 'wind', 'crown'],
  ['plate', 'energy', 'train', 'regulator'],
  ['regulator'],
  ['case', 'crown', 'face'],
]
// Coordinates: focal point, Euler orientation, vertical span, min width.
export const views = [
  [0.095, 0, 0, -0.262, -0.28, -0.01, 7.68, 7.7],
  [0, 0, 0, -0.28, -0.18, -0.03, 7.42, 7.6],
  [1.67, 0.715, 0, -0.32, -0.12, -0.03, 4.36, 4.65],
  [0, 0.05, 0, -0.05, -0.045, 0, 6.03, 6.12],
  [-0.204, -1, 0.314, 0, 0, -PI / 2, 3.87, 3.12],
  [0.095, 0, 0, -0.262, -0.28, -0.01, 7.68, 7.7],
]
const lerp = (a, b, t) => a + t * (b - a)
export class Exhibition {
  constructor(el, prefs, events) {
    this.prefs = prefs
    this.el = el
    this.events = events
    this.renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' })
    const r = this.renderer
    r.toneMapping = T.NeutralToneMapping
    r.toneMappingExposure = 0.96
    this.canvas = r.domElement
    el.replaceChildren(this.canvas)
    this.world = new T.Scene()
    this.world.environment = studio()
    this.world.environmentIntensity = 1.02
    this.world.add(new T.HemisphereLight(0xfff9ef, 0xabc6eb, 0.55))
    const light = (color, value, x, y, z) => {
      const l = new T.DirectionalLight(color, value)
      l.position.set(x, y, z)
      this.world.add(l)
    }
    light(0xffecd5, 1.6, -4, 6, 4.1)
    light(0xd2eaff, 0.72, 5, 1, 4)
    light(0xffbe7d, 2.44, -5, 2, -3)
    this.perspective = new T.PerspectiveCamera(25, 1, 1, 60)
    this.perspective.position.z = 19
    this.ortho = new T.OrthographicCamera(-1, 1, 1, -1, 1, 60)
    this.ortho.position.z = 19
    this.mount = group(this.world)
    const root = (this.root = group(this.mount))
    const m = finishes()
    const mechanism = machine(root, m)
    const watch = exterior(root, m)
    this.parts = { ...mechanism.parts, ...watch.parts }
    this.base = new Map(Object.values(this.parts).map((o) => [o, o.position.clone()]))
    this.sync = (s) => {
      if (!this.parts.dial.visible || this.exploded || this.animating || this.visible.size > 3)
        mechanism.sync(s)
      watch.sync(s)
    }
    this.pointer()
    this.pickables = new T.Raycaster()
    this.chapter = 0
    this.view = views[0].slice()
    this.pass = new RigidPass(r)
    this.resize()
    this.go(0, true)
  }
  resize() {
    const w = Math.max(1, this.el.clientWidth),
      h = Math.max(1, this.el.clientHeight)
    this.width = w
    this.height = h
    this.aspect = w / h
    const ratio = this.prefs.quality === 'light' ? 1 : Math.min(2, window.devicePixelRatio || 1)
    this.renderer.setPixelRatio(ratio)
    this.renderer.setSize(w, h, false)
    this.dirty = true
  }
  go(ch, instant = false) {
    this.chapter = ch
    this.selected = null
    this.behindDial = null
    this.exploded = false
    this.visible = new Set(presets[ch])
    this.aim(views[ch], instant)
  }
  aim(to, instant = false) {
    this.from = this.view.slice()
    this.target = to.slice()
    this.begin = performance.now()
    this.animating = !instant && !this.prefs.reduce
    this.dirty = true
    if (!this.animating) {
      this.view = to.slice()
      this.show(1)
    } else this.show(0)
  }
  show(t) {
    const face = this.visible.has('face')
    const reveal = !face && this.parts.dial.visible && t < 0.66 && this.chapter === 1 && this.animating
    for (const [layer, ids] of Object.entries(layers))
      for (const id of ids) {
        const obj = this.parts[id]
        obj.visible = this.visible.has(layer) || (layer === 'face' && reveal)
        obj.position.copy(this.base.get(obj))
        if (this.exploded && layer !== 'case')
          obj.position.z += { face: 1.6, bridges: 0.91, display: 0.56, wind: 0.28, plate: -0.5 }[layer] || 0
        if (layer === 'face' && reveal) {
          obj.position.z += t * 2.8
          obj.position.y += t * t * 19
        }
        if (layer === 'face' && face && this.animating && this.from[6] < 7.6 && this.chapter !== 0) {
          obj.position.z += 1.25 * (1 - t)
          obj.position.y += 8 * (1 - t) ** 2
        }
      }
    // The opaque dial covers the movement when the watch is assembled.
    this.parts.stem.visible = this.visible.has('wind')
    if (face && !this.exploded && !this.animating && this.visible.has('case')) {
      for (const id of Object.keys(layers).filter((x) => x !== 'case' && x !== 'face' && x !== 'crown'))
        if (!this.selected) for (const k of layers[id]) this.parts[k].visible = false
    }
    this.dirty = true
  }
  focus(id) {
    this.selected = id
    if (!id) {
      this.aim(views[this.chapter])
      return
    }
    const o = this.parts[id]
    if (!o) return
    const owner = Object.keys(layers).find((k) =>
      layers[k].some((v) => this.parts[v] === o || this.parts[v].getObjectById(o.id))
    )
    if (owner && !this.visible.has(owner)) {
      this.visible.add(owner)
      if (owner === 'face') this.visible = new Set(presets[0])
    }
    if (owner === 'face') this.visible.add('case')
    if (owner && !['face', 'case', 'crown'].includes(owner)) {
      this.visible.delete('face')
      if (owner !== 'bridges') this.visible.delete('bridges')
      if (!['display'].includes(owner)) this.visible.delete('display')
      this.visible.add('plate')
    }
    this.animating = false
    this.show(1)
    const a = this.location(id)
    const context =
      (this.chapter === 4 && owner === 'regulator') ||
      (this.chapter === 2 && ['energy', 'wind', 'crown'].includes(owner))
    const v = views[context ? this.chapter : 1].slice()
    if (!['case', 'dial', 'strap', 'hands', 'plate', 'bridges'].includes(id)) {
      v[0] = a.x * 0.75 + v[0] * 0.25
      v[1] = a.y * 0.75 + v[1] * 0.25
      v[6] = Math.min(v[6], 4.4)
      v[7] = Math.min(v[7], 4.8)
    }
    this.aim(v)
  }
  location(id) {
    const obj = this.parts[id]
    const p = new T.Vector3()
    if (id === 'stem') p.x = 2.28
    if (id === 'hands') p.z = 0.898
    if (id === 'dial') p.set(0.94, 0.96, 0.64)
    if (id === 'case') p.set(0, 2.84, 0.78)
    if (id === 'plate') p.set(-1.58, 1.365, -0.302)
    if (id === 'spring') p.set(0.586, 0.2, -0.08)
    if (id === 'arbor') p.z = 0.265
    if (id === 'clickSpring') p.set(1.28, 1.96, 0)
    if (id === 'strap') p.y = 3.47
    if (id === 'bridges') p.set(-1.53, 0, 0.4)
    if (id === 'hairspring') p.y = 0.5
    return this.root.worldToLocal(obj.localToWorld(p))
  }
  glint() {
    const v = this.root.localToWorld(new T.Vector3(-2.213, 1.734, 0.84)).project(this.camera)
    return [(v.x * 0.5 + 0.5) * this.el.clientWidth, (-v.y * 0.5 + 0.5) * this.el.clientHeight]
  }
  position(id) {
    const v = this.root.localToWorld(this.location(id)).project(this.camera)
    return [(v.x * 0.5 + 0.5) * this.el.clientWidth, (-v.y * 0.5 + 0.5) * this.el.clientHeight]
  }
  changeLayer(key) {
    if (this.visible.has(key)) this.visible.delete(key)
    else {
      this.visible.add(key)
      if (!['case', 'face', 'crown'].includes(key)) this.visible.delete('face')
    }
    if (key === 'face' && !this.exploded) {
      if (this.visible.has('face')) {
        this.behindDial = new Set(this.visible)
        this.behindDial.delete('face')
        this.visible = new Set(presets[0])
      } else this.visible = this.behindDial || new Set(presets[1])
    }
    this.animating = false
    this.selected = null
    this.show(1)
    if (key === 'face' && !this.exploded) this.aim(this.visible.has('face') ? views[0] : views[this.chapter])
  }
  orient(dx, dy) {
    this.animating = false
    this.view[4] += dx
    this.view[3] = T.MathUtils.clamp(this.view[3] + dy, -1.49, 1.49)
    this.dirty = true
    this.show(1)
  }
  zoom(factor) {
    this.animating = false
    const ratio = this.view[7] / this.view[6]
    this.view[6] = T.MathUtils.clamp(this.view[6] * factor, 1.4, 13)
    this.view[7] = this.view[6] * ratio
    this.show(1)
  }
  pointer() {
    let drag
    const el = this.el
    el.onpointerdown = (e) => {
      if (e.target !== this.canvas) return
      drag = { x: e.clientX, y: e.clientY, d: 0 }
      el.setPointerCapture(e.pointerId)
    }
    el.onpointermove = (e) => {
      if (!drag) return
      const x = e.clientX - drag.x,
        y = e.clientY - drag.y
      drag.d += Math.hypot(x, y)
      if (drag.d > 4) this.orient(x * 0.008, y * 0.008)
      drag.x = e.clientX
      drag.y = e.clientY
    }
    el.onpointerup = (e) => {
      if (drag && drag.d < 5) this.pick(e)
      drag = null
    }
    el.onpointercancel = () => {
      drag = null
    }
    el.onwheel = (e) => {
      if (Math.abs(e.deltaY) > 0) {
        e.preventDefault()
        this.zoom(Math.exp(e.deltaY * 0.001))
      }
    }
    el.onkeydown = (e) => {
      const d = { ArrowUp: [0, -0.19], ArrowDown: [0, 0.19], ArrowRight: [0.19, 0], ArrowLeft: [-0.19, 0] }[
        e.key
      ]
      if (d) {
        e.preventDefault()
        this.orient(...d)
      }
      if (['+', '=', '-'].includes(e.key)) this.zoom(e.key === '-' ? 1.14 : 0.87)
      if (e.key === 'Home') this.aim(views[this.chapter])
    }
  }
  pick(e) {
    const { left, top, width, height } = this.el.getBoundingClientRect()
    this.pickables.setFromCamera(
      { x: ((e.clientX - left) * 2) / width - 1, y: 1 - ((e.clientY - top) * 2) / height },
      this.camera
    )
    for (const hit of this.pickables.intersectObject(this.root)) {
      let o = hit.object,
        id = ''
      for (; o && o !== this.root; o = o.parent) {
        if (!o.visible) break
        if (!id && o.name && this.parts[o.name]) id = o.name
      }
      if (o === this.root && id) {
        this.events.select(id)
        return
      }
    }
  }
  draw(s, now) {
    const face = this.visible.has('face') && !this.exploded
    const change = face || !this.visible.has('regulator') ? this.prevQ !== s.q : this.prevT !== s.t
    if (!this.winding && !change && !this.dirty && !this.animating && this.prevReserve === s.reserve)
      return false
    this.prevReserve = s.reserve
    this.prevT = s.t
    this.prevQ = s.q
    if (this.animating) {
      const f = Math.min(1, Math.max(0, (now - this.begin) / 820)),
        k = f * f * (3 - 2 * f)
      this.view = this.from.map((v, i) => lerp(v, this.target[i], k))
      if (f === 1) this.animating = false
      this.show(k)
    }
    const [x, y, z, rx, ry, rz, h, w] = this.view
    this.root.position.set(-x, -y, -z)
    this.mount.rotation.set(rx, ry, rz, 'YXZ')
    const height = Math.max(h, w / this.aspect)
    const cam = (this.camera = this.chapter === 4 ? this.ortho : this.perspective)
    if (cam.isOrthographicCamera) {
      cam.right = (height * this.aspect) / 2
      cam.left = -cam.right
      cam.top = height / 2
      cam.bottom = -height / 2
    } else {
      cam.aspect = this.aspect
      cam.fov = (360 / PI) * Math.atan(height / 38)
    }
    cam.updateProjectionMatrix()
    if (this.winding) {
      const f = T.MathUtils.clamp((now - this.winding.time) / 510, 0, 1)
      const k = 1 - (1 - f) ** 3
      this.sync({
        ...s,
        crown: lerp(this.winding.from, s.crown, k),
        reserve: lerp(this.winding.start, s.reserve, k),
      })
      if (f >= 1) this.winding = null
    } else this.sync(s)
    const front =
      !this.animating &&
      !this.winding &&
      !this.selected &&
      !this.exploded &&
      Math.abs(rx) < 0.52 &&
      Math.abs(ry) < 0.52
    const foreground = !front
      ? null
      : face
        ? ['hands']
        : this.chapter === 3 && this.visible.has('plate') && !this.visible.has('case')
          ? [
              'centre',
              'third',
              'fourth',
              'escape',
              'fork',
              'balance',
              'hairspring',
              'barrel',
              'arbor',
              'cannon',
              'intermediate',
              'hourWheel',
              'ratchet',
              'crownWheel',
              'stem',
              'click',
              'clickSpring',
              'bridges',
            ]
          : null
    this.pass.render(this.world, cam, this.root, foreground, this.dirty)
    this.dirty = false
    return true
  }
}
