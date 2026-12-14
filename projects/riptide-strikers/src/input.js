export class Input {
  constructor() {
    this.held = new Set()
    this.pad = {}
    this.prev = []
    this.usingPad = false
    this.clear()
  }
  clear() {
    this.held.clear()
    this.edges = { pass: false, release: false, slide: false }
    this.pad = {}
  }
  consume() {
    const key = (...keys) => keys.some((k) => this.held.has(k))
    const x = Number(key('ArrowRight', 'KeyD')) - Number(key('KeyA', 'ArrowLeft'))
    const y = Number(key('ArrowDown', 'KeyS')) - Number(key('KeyW', 'ArrowUp'))
    const out = {
      x: x || this.pad.x || 0,
      y: y || this.pad.y || 0,
      shoot: key('KeyK', 'KeyX') || this.pad.shoot,
      lob: key('ShiftLeft', 'ShiftRight') || this.pad.lob,
      ...this.edges
    }
    this.edges = { pass: false, release: false, slide: false }
    return out
  }
  key(code, down) {
    this.usingPad = false
    if (down) {
      this.held.add(code)
      if (code === 'KeyJ' || code === 'KeyZ') {
        this.edges.pass = true
        this.edges.lob = this.held.has('ShiftRight') || this.held.has('ShiftLeft')
      }
      if (code === 'Space') this.edges.slide = true
      if (code === 'Enter') this.edges.skip = true
    } else {
      if (this.held.has(code) && (code === 'KeyK' || code === 'KeyX')) {
        this.edges.release = true
        this.edges.lob = this.held.has('ShiftRight') || this.held.has('ShiftLeft')
        const up = this.held.has('ArrowUp') || this.held.has('KeyW')
        const down = this.held.has('ArrowDown') || this.held.has('KeyS')
        this.edges.aim = Number(down) - Number(up)
      }
      this.held.delete(code)
    }
  }
  poll(playing, menu, review = false) {
    if (this.disabled) return
    let p
    try {
      p = navigator.getGamepads?.()?.[0]
    } catch {
      // Embedded browsers may disable the Gamepad API. Keep keyboard play live.
      this.disabled = true
      this.pad = {}
      return
    }
    if (!p) {
      this.pad = {}
      this.prev = []
      return
    }
    const buttons = p.buttons.map((b) => b.pressed)
    const hit = (j) => buttons[j] && !this.prev[j]
    const axis = (j) => (Math.abs(p.axes[j]) > 0.22 ? p.axes[j] : 0)
    const x = axis(0) || (buttons[15] ? 1 : 0) - (buttons[14] ? 1 : 0)
    const y = axis(1) || (buttons[13] ? 1 : 0) - (buttons[12] ? 1 : 0)
    if (x || y || buttons.some(Boolean)) this.usingPad = true
    this.pad = { x, y, shoot: buttons[2], lob: buttons[4] }
    if (review) {
      if (hit(0)) menu('play')
      if (hit(1) || hit(9)) menu('close')
      if (hit(2)) menu('camera')
      if (hit(3)) menu('speed')
      if (hit(4)) menu('prev')
      if (hit(5)) menu('next')
      if (hit(14)) menu('back')
      if (hit(15)) menu('forward')
    } else if (hit(9)) menu('pause')
    else if (playing) {
      if (hit(0)) this.edges.pass = true
      if (hit(1)) this.edges.slide = true
      if (!buttons[2] && this.prev[2]) this.edges.release = true
    } else {
      if (hit(0)) menu('enter')
      if (hit(1)) menu('escape')
      if (hit(14)) menu('left')
      if (hit(15)) menu('right')
      if (hit(12)) menu('up')
      if (hit(13)) menu('down')
    }
    this.prev = buttons
  }
}
