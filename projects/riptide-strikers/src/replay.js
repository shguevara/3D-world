import { Movie, videoType } from './movie.js'
import { drawReplay } from './replay-scene.js'
import { CAST, TEAMS, clamp } from './roster.js'
import { svg } from './menus.js'

const presets = [
  ['Corner', 0.82, 0.29, 625],
  ['Chase', 1.49, 0.19, 480],
  ['Aerial', 0.11, 0.92, 998]
]
const speeds = [0.5, 0.25, 1]
const clock = (value) => Math.floor(value / 60) + ':' + String(value % 60).padStart(2, '0')
const button = (act, content, title) =>
  '<button type="button" data-review="' +
  act +
  '" title="' +
  title +
  '" aria-label="' +
  title +
  '">' +
  content +
  '</button>'

export class Replay {
  constructor(root, renderer, sound, clips, reduced, close) {
    this.root = root
    this.renderer = renderer
    this.sound = sound
    this.clips = clips
    this.close = close
    this.view = reduced ? 2 : 0
    this.speed = 0
    this.reduced = reduced
    this.saveName = videoType(sound.prefs.sound) ? 'Save clip' : 'Save frame'
    root.hidden = false
    root.innerHTML = `
      <div class="film-heading">
        <div class="film-tag"><i></i> GOAL REPLAY</div>
        <div class="film-title"></div>
      </div>
      <div class="film-exit">${button('save', svg('download') + this.saveName, this.saveName + ' (V)')}${button('close', svg('back'), 'Close replay (Esc)')}</div>
      <div class="film-controls">
        <div class="film-strip">
          ${button('prev', '‹', 'Previous goal')}
          <strong class="film-count"></strong>
          ${button('next', '›', 'Next goal')}
          <span class="film-hint">Drag to orbit</span>
          ${button('camera', '', 'Camera angle (C)')}
          ${button('speed', '', 'Change playback speed (S)')}
        </div>
        <div class="film-bar">
          ${button('play', svg('pause'), 'Play or pause replay (Space)')}
          <input aria-label="Goal timeline" type="range" min="0" max="1000" step="1" value="0"/>
          <output></output>
        </div>
      </div>`
    this.bar = root.querySelector('input')
    this.bar.oninput = () => this.seek((this.bar.valueAsNumber / 1000) * this.clip.duration)
    root.onclick = (e) => {
      const b = e.target.closest('[data-review]')
      if (b) this.action(b.dataset.review)
    }
    root.onpointerdown = (e) => {
      if (e.target !== root || this.movie) return
      this.drag = [e.clientX, e.clientY, this.orbit.yaw, this.orbit.pitch]
      root.setPointerCapture(e.pointerId)
    }
    root.onpointermove = (e) => {
      if (!this.drag || !root.hasPointerCapture(e.pointerId)) return
      const [x, y, yaw, pitch] = this.drag
      this.orbit.yaw = yaw - ((e.clientX - x) * 5.6) / root.clientWidth
      this.orbit.pitch = clamp(pitch + ((e.clientY - y) * 2.6) / root.clientHeight, 0.17, 1.29)
      this.dirty = true
    }
    root.onlostpointercapture = () => {
      this.drag = null
    }
    root.onwheel = (e) => {
      if (e.target !== root || this.movie) return
      e.preventDefault()
      this.orbit.distance = clamp(this.orbit.distance + e.deltaY * 0.63, 410, 1270)
      this.dirty = true
    }
    this.open(clips.length - 1)
    this.button('play').focus({ preventScroll: true })
  }
  button(name) {
    return this.root.querySelector('[data-review="' + name + '"]')
  }
  camera() {
    const [name, yaw, pitch, distance] = presets[this.view]
    this.orbit = { yaw: yaw * (this.clip.goal.team ? -1 : 1), pitch, distance }
    this.button('camera').innerHTML = svg('camera') + name
    this.dirty = true
  }
  open(index) {
    this.index = (index + this.clips.length) % this.clips.length
    this.clip = this.clips[this.index]
    const { goal, score, remaining } = this.clip
    this.t = 0
    this.camera()
    this.sound.event('replay')
    const name = goal.own ? 'Own goal' : CAST[goal.team][goal.id % 4]
    const kind = goal.own
      ? ''
      : goal.kind === 'wake'
        ? 'Wake ride'
        : goal.kind === 'shot'
          ? 'Shot'
          : goal.kind || 'Run-in'
    this.root.querySelector('.film-title').textContent =
      TEAMS[goal.team] +
      '  ' +
      score.join('–') +
      '   /   ' +
      name +
      (kind ? '  ·  ' + kind : '') +
      '   /   ' +
      clock(Math.ceil(remaining))
    this.root.querySelector('.film-count').textContent =
      'Goal ' + (this.index + 1) + ' / ' + this.clips.length
    this.button('prev').disabled = this.button('next').disabled = this.clips.length < 2
    this.button('speed').textContent = speeds[this.speed] + '×'
    this.setPlaying(true)
    this.tick(0)
  }
  seek(t) {
    this.setPlaying(false)
    this.t = clamp(t, 0, this.clip.duration)
    this.dirty = true
    this.tick(0)
  }
  setPlaying(playing) {
    this.playing = playing
    this.button('play').innerHTML = svg(
      playing ? 'pause' : this.t >= this.clip.duration ? 'restart' : 'play'
    )
  }
  progress(t) {
    this.root.querySelector('.film-hint').textContent =
      'Exporting  ' + Math.floor((100 * t) / this.clip.duration) + '%'
  }
  releaseMovie(label) {
    this.movie = null
    this.bar.disabled = false
    this.root.classList.remove('exporting')
    this.button('save').innerHTML = svg('download') + this.saveName
    this.button('save').ariaLabel = this.saveName + ' (V)'
    const hint = this.root.querySelector('.film-hint')
    hint.textContent = label
    this.expireHint = setTimeout(() => {
      hint.textContent = 'Drag to orbit'
    }, 2500)
  }
  action(key) {
    if (key === 'save') {
      if (this.movie) return this.movie.cancel()
      this.setPlaying(false)
      clearTimeout(this.expireHint)
      this.bar.disabled = true
      this.drag = null
      this.root.classList.add('exporting')
      this.button('save').innerHTML = svg('back') + 'Cancel'
      this.button('save').ariaLabel = 'Cancel export'
      this.movie = new Movie(this, speeds[this.speed])
      this.movie.start()
      return
    }
    if (this.movie && key !== 'close') return
    if (key === 'close') {
      this.close()
      return
    }
    if (key === 'prev' || key === 'next') this.open(this.index + (key === 'next' ? 1 : -1))
    if (key === 'back' || key === 'forward') this.seek(this.t + (key === 'forward' ? 0.12 : -0.12))
    if (key === 'play') {
      if (this.t >= this.clip.duration) this.t = 0
      this.setPlaying(!this.playing)
    }
    if (key === 'camera') {
      this.view = (this.view + 1) % presets.length
      this.camera()
    }
    if (key === 'speed') {
      this.speed = (this.speed + 1) % speeds.length
      this.button('speed').textContent = speeds[this.speed] + '×'
    }
  }
  key(code) {
    const binding = {
      Escape: 'close',
      KeyR: 'close',
      KeyP: 'close',
      ArrowLeft: 'back',
      ArrowRight: 'forward',
      ArrowUp: 'prev',
      ArrowDown: 'next',
      KeyC: 'camera',
      KeyV: 'save',
      KeyS: 'speed',
      Space: 'play'
    }
    if (binding[code]) this.action(binding[code])
  }
  tick(dt) {
    if (!this.playing && !this.dirty) return
    const { duration, impact } = this.clip
    const before = this.t
    if (this.playing) this.t = Math.min(duration, before + dt * speeds[this.speed])
    if (this.playing && this.t > before) {
      for (const frame of this.clip.frames) {
        const time = frame.time - this.clip.first
        if (time > this.t) break
        if (time > before)
          for (const cue of frame.cues || []) if (cue !== 'goal') this.sound.event(cue)
      }
    }
    if (before < impact && this.t >= impact) this.sound.event('goal')
    if (this.t >= duration) this.setPlaying(false)
    this.bar.value = (this.t * 1000) / duration
    this.bar.style.setProperty('--progress', (100 * this.t) / duration + '%')
    this.root.querySelector('output').textContent =
      this.t.toFixed(1) + ' / ' + duration.toFixed(1) + 's'
    drawReplay(this.renderer.c, this.renderer.art, this.clip, this.t, this.orbit)
    this.dirty = false
  }
  dispose() {
    this.movie?.cancel()
    clearTimeout(this.expireHint)
    for (const prop of [
      'onclick',
      'onwheel',
      'onpointerdown',
      'onpointermove',
      'onlostpointercapture'
    ])
      this.root[prop] = null
    this.root.replaceChildren()
    this.root.hidden = true
  }
}
