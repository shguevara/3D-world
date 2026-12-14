// World coordinates are sufficient to rebuild a play from a different camera.
// The live match never runs while the operator is inspecting this history.
import { clamp } from './roster.js'
const WINDOW = 3.8,
  TAIL = 0.8,
  MAX_GOALS = 16
function frame(g) {
  const { x, y, z, vx, vy, angle, kind, last, perfect, ride, owner } = g.ball
  return {
    time: g.time,
    remaining: g.remaining,
    venue: g.venue,
    tide: g.tide,
    ball: {
      x,
      y,
      z,
      vx,
      vy,
      angle,
      kind,
      team: last?.team,
      id: last?.id,
      perfect,
      riding: ride?.w.id,
      held: !!owner
    },
    players: g.players.map(({ wake, plan, ...p }) => p),
    // Point objects are append-only. The recorded length hides future points.
    wakes: g.wakes.map(({ pts, team, id, hot, used, life }) => ({
      pts,
      n: pts.length,
      team,
      id,
      hot,
      used,
      life
    }))
  }
}

export class Highlights {
  constructor() {
    this.frames = []
    this.clips = []
    this.lastTime = -1
    this.scored = false
    this.cues = []
  }
  sample(g) {
    if (g.phase === 'ready') {
      this.cues = []
      if (this.scored) {
        this.scored = false
        this.frames = []
      }
      if (!this.frames.length) this.frames.push(frame(g))
      return
    }
    if (g.phase === 'result' || this.scored) return
    const goal = g.phase === 'goal'
    if (!goal && g.time - this.lastTime < 1 / 60 - 1e-6) return
    this.lastTime = g.time
    const f = frame(g)
    // Cues are copied by the fixed tick before the display drains the queue.
    f.cues = this.cues || []
    this.cues = []
    if (goal) {
      // The live celebration parks the ball behind the line. Use the exact
      // crossing point here, then animate the net catching it in the tail.
      Object.assign(f.ball, g.lastGoal.crossing)
    }
    this.frames.push(f)
    while (this.frames[0].time < g.time - WINDOW) this.frames.shift()
    if (!goal) return
    this.scored = true
    const first = this.frames[0].time
    const clip = {
      venue: g.venue,
      frames: this.frames,
      goal: g.lastGoal,
      score: g.score.slice(),
      remaining: g.remaining,
      first,
      impact: f.time - first,
      duration: f.time - first + TAIL
    }
    this.clips.push(clip)
    if (this.clips.length > MAX_GOALS) this.clips.shift()
    this.frames = []
  }
}
function mix(a, b, keys, u) {
  const p = { ...(u < 0.5 ? a : b) }
  for (const k of keys) p[k] = a[k] + u * (b[k] - a[k])
  return p
}
export function atTime(clip, t) {
  const frames = clip.frames,
    time = clamp(t, 0, clip.duration) + clip.first
  let i = Math.min(frames.length - 1, Math.floor(60 * (time - clip.first)))
  while (i > 0 && frames[i].time > time) i--
  while (i + 1 < frames.length && frames[i + 1].time <= time) i++
  const f = frames[i],
    q = frames[i + 1] || f
  const u = q === f ? 0 : clamp((time - f.time) / (q.time - f.time), 0, 1)
  const ball = mix(f.ball, q.ball, ['x', 'y', 'z', 'angle'], u)
  const after = Math.max(0, t - clip.impact)
  if (after) {
    const dir = clip.goal.team ? -1 : 1
    ball.x += dir * 52 * (1 - Math.exp(-after * 22)) * (0.8 + 0.24 * Math.sin(after * 15))
    ball.z =
      ball.z * Math.max(0, 1 - after * 2) +
      Math.abs(Math.sin(after * 12)) * 13 * Math.exp(-after * 2)
    ball.angle += dir * Math.min(after, 0.36) * 7
  }
  const players = f.players.map((p, j) => mix(p, q.players[j], ['x', 'y', 'vx', 'vy', 'stride'], u))
  return { ball, players, wakes: f.wakes, tide: f.tide, time, after, index: i }
}
