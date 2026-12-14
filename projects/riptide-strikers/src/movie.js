import { buffer, box, ink, white, yellow, text } from './draw.js'
import { drawReplay } from './replay-scene.js'
import { CAST } from './roster.js'
import { venues } from './venues.js'
import { Sound } from './audio.js'

// Isolated canvas and synthesized soundtrack only. No screen, mic or live
// input capture. The encoder runs in real time at the selected replay speed.
export function videoType(sound = true) {
  if (!globalThis.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return ''
  return (
    ['video/webm;codecs=vp8' + (sound ? ',opus' : ''), 'video/webm', 'video/mp4'].find((m) =>
      MediaRecorder.isTypeSupported(m)
    ) || ''
  )
}
function name(clip) {
  const { team, id, own } = clip.goal
  return own ? 'Own goal' : CAST[team][id % 4]
}
function download(blob, file) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = file
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
function broadcast(c, r, t) {
  const { clip, orbit, renderer } = r
  drawReplay(c, renderer.art, clip, t, orbit)
  const done = t >= clip.impact
  const score = [...clip.score]
  if (!done) score[clip.goal.team]--
  const col = done ? yellow : white
  box(c, ink, 59, 43, 358, 65, 7)
  box(c, '#f9372a', 63, 47, 123, 57, 6)
  box(c, '#1254d7', 288, 47, 125, 57, 6)
  text(c, 'SUNS', 124, 74, 37)
  text(c, score.join('–'), 237, 73, 42, col)
  text(c, 'ORCAS', 350, 74, 37)
  box(c, ink, 1269, 43, 275, 56, 7)
  text(c, 'RIPTIDE STRIKERS', 1405, 70, 35, yellow)
  const { kind, own, perfect } = clip.goal
  const who = name(clip).toUpperCase()
  const move = own ? '' : kind ? (kind === 'wake' ? 'Wake ride' : kind) : 'Run-in'
  const label = done ? 'GOAL!  /  ' + who : venues[clip.venue].name.toUpperCase()
  box(c, ink, 60, 765, 442, 84, 10)
  box(c, col, 64, 769, 434, 76, 9)
  text(c, label, 281, 805, 49, ink)
  if (move) {
    const sub = (perfect ? 'PERFECT  ' : '') + move.toUpperCase()
    box(c, ink, 500, 784, sub.length * 17 + 52, 61, 7)
    text(c, sub, 526 + sub.length * 8.5, 813, 34)
  }
}
export class Movie {
  constructor(replay, speed) {
    this.r = replay
    this.speed = speed
    this.c = buffer(1280, 720)
    this.c.scale(0.8, 0.8)
    this.file = 'Riptide-' + name(replay.clip).replace(' ', '-') + '-' + replay.clip.score.join('-')
    this.parts = []
    this.cursor = 0
    this.cancel = this.cancel.bind(this)
  }
  start() {
    const { r, c } = this
    const prefs = { ...r.sound.prefs }
    const mimeType = videoType(prefs.sound)
    if (!mimeType) {
      broadcast(c, r, r.t)
      c.canvas.toBlob((b) => {
        if (!this.closed && b) download(b, this.file + '.png')
        this.finish(b ? 'Image ready' : 'Save failed')
      })
      return
    }
    try {
      this.stream = c.canvas.captureStream(30)
      if (prefs.sound && window.AudioContext) {
        this.context = new AudioContext()
        const mix = this.context.createMediaStreamDestination()
        this.track = new Sound(prefs)
        this.track.wake(mix)
        this.track.steps = Infinity
        this.stream.addTrack(mix.stream.getAudioTracks()[0])
      }
      const rec = (this.recorder = new MediaRecorder(this.stream, {
        mimeType,
        videoBitsPerSecond: 6000000
      }))
      rec.ondataavailable = (e) => {
        if (e.data.size) this.parts.push(e.data)
      }
      rec.onerror = () => this.finish('Save failed')
      rec.onstop = () => {
        if (this.closed) return
        if (!this.parts.length) return this.finish('Save failed')
        const ext = mimeType.startsWith('video/mp4') ? 'mp4' : 'webm'
        download(new Blob(this.parts, { type: 'video/' + ext }), this.file + '.' + ext)
        this.finish('Clip ready')
      }
      document.addEventListener('visibilitychange', this.cancel)
      rec.start()
      this.time = performance.now()
      this.draw()
    } catch {
      this.finish('Save failed')
    }
  }
  draw() {
    if (this.closed) return
    const { r, recorder } = this
    const { clip } = r
    const t = Math.min(clip.duration, (performance.now() - this.time) * 0.001 * this.speed)
    if (t >= clip.duration || this.last === undefined || t - this.last >= this.speed / 36) {
      this.last = t
      broadcast(this.c, r, t)
      if (this.track) {
        let f = clip.frames[this.cursor]
        while (f && f.time - clip.first <= t + 1e-6) {
          for (const e of f.cues || []) this.track.event(e)
          f = clip.frames[++this.cursor]
        }
        if (!this.opened) {
          this.track.event('replay')
          this.opened = true
        }
        if (t < clip.impact) {
          const frame = clip.frames[Math.max(0, this.cursor - 1)]
          this.track.play({
            phase: 'play',
            player: frame.players[0],
            remaining: frame.remaining,
            venue: clip.venue
          })
        }
      }
      r.progress(t)
    }
    if (t < clip.duration) this.request = requestAnimationFrame(() => this.draw())
    else
      this.tail = setTimeout(() => {
        if (recorder.state === 'recording') recorder.stop()
      }, 120)
  }
  cancel() {
    this.finish('Cancelled')
  }
  finish(label) {
    if (this.closed) return
    this.closed = true
    document.removeEventListener('visibilitychange', this.cancel)
    clearTimeout(this.tail)
    cancelAnimationFrame(this.request)
    if (this.recorder?.state === 'recording') this.recorder.stop()
    this.stream?.getTracks().forEach((track) => track.stop())
    this.context?.close().catch(() => {})
    this.parts = []
    this.r.releaseMovie(label)
  }
}
