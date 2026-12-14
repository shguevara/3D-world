import { Match, neutral } from './match.js'
import { moveBall, possess } from './ball.js'
import { decide } from './ai.js'
import { STEP } from './roster.js'

const lessons = [
  { name: 'One-two', player: 0, others: [1] },
  { name: 'Wake finish', player: 1, others: [] },
  { name: 'Return volley', player: 2, others: [] },
  { name: 'Perfect Cyclone', player: 0, others: [7] }
]

// Reuse actual player movement, the ball integrator, the keeper and both
// possession rules. Each drill isolates one input and grades its outcome.
export class Practice extends Match {
  constructor() {
    super(83)
    this.practice = true
    this.attempts = [0, 0, 0, 0]
    this.setup(0)
  }
  setup(index) {
    this.kickoff(0)
    this.events = []
    this.lesson = index
    this.task = lessons[index]
    this.active = [this.task.player, ...this.task.others].map((i) => this.players[i])
    for (const p of this.players) p.benched = !this.active.includes(p)
    this.player = this.active[0]
    this.player.x = index === 3 ? -33 : -283
    this.player.y = 0
    this.time = 0
    this.attempts[index]++
    this.feedback = null
    this.launched = false
    this.resultShot = null
    this.success = false
    this.startPasses = this.stats.passes[0]
    this.startReturns = this.stats.oneTwos[0]
    this.startVolleys = this.stats.volleys[0]
    if (index === 0) {
      Object.assign(this.players[1], { x: 185, y: -130 })
      this.passTarget = this.players[1]
    }
    if (index === 2) Object.assign(this.ball, { owner: null, x: 529, y: 0, z: 5, last: null })
    else possess(this, this.player)
    this.emit('whistle', this.player)
  }
  prompt(pad) {
    const [j, k, space] = pad ? ['A', 'X', 'B'] : ['J', 'K', 'Space']
    if (this.feedback) return this.feedback
    const b = this.ball
    if (this.lesson === 0) {
      if (b.returnTo || this.stats.oneTwos[0] > this.startReturns) return 'Follow the return pass.'
      return b.target
        ? 'Tap ' + j + ' again now!'
        : 'Tap ' + j + ' to pass. Tap ' + j + ' again before Mika receives it.'
    }
    if (this.lesson === 1) {
      if (b.ride?.finish)
        return b.ride.finish.timed ? 'Special locked in!' : 'Early kick. Wait for gold next time.'
      return this.player.slide > 0 && this.player.slide <= 0.17
        ? 'Release ' + k + ' now!'
        : 'Press ' + space + ' to slide. Tap ' + k + ' as the meter turns gold.'
    }
    if (this.lesson === 2) {
      if (this.time && b.x - this.player.x < 214 && b.vx < 0) return 'Tap ' + k + ' now!'
      return 'Press ' + j + ' to serve. Tap ' + k + ' as the ball enters the ring.'
    }
    return 'Hold ' + k + '. Aim up or down and release in gold to score.'
  }
  finish(success, message) {
    this.feedback = message
    this.success = success
    this.wait = success ? 1.25 : 1.1
    this.phase = 'feedback'
    this.emit(success ? 'goal' : 'post', this.ball, { team: 0 })
  }
  step(i = neutral, dt = STEP) {
    if (this.phase === 'result') return
    const index = this.lesson,
      b = this.ball
    if (this.phase === 'feedback') {
      this.wait -= dt
      if (this.wait <= 0) {
        if (this.success && index === lessons.length - 1) this.result()
        else this.setup(index + Number(this.success))
      }
      return
    }
    if (this.phase === 'ready') {
      if (![i.pass, i.slide, i.pass, i.shoot || i.release][index]) return
      this.phase = 'play'
      if (index === 2) {
        b.vx = -1040
        b.vz = 89
        b.kind = 'shot'
        b.lifetime = 1.45
        this.emit('shot', b)
      }
    }
    this.time += dt
    if (index === 0 && i.pass && b.target && b.target === this.player) b.returnTo = b.last
    const controlled = this.player
    for (const p of this.active) {
      let cmd = neutral
      if (p.keeper || b.returnTo === p) cmd = decide(this, p)
      else if (p === controlled)
        cmd = {
          x: 0,
          y: 0,
          aim: i.aim ?? i.y ?? 0,
          pass: index === 0 && i.pass && b.owner === p && this.stats.passes[0] === this.startPasses,
          slide: index === 1 && i.slide,
          shoot: index === 3 && i.shoot,
          release: index !== 0 && i.release
        }
      this.move(p, cmd, dt)
    }
    this.aim = i.y || 0
    this.passTarget = null
    moveBall(this, dt)
    if (index === 0) {
      if (this.stats.oneTwos[0] > this.startReturns && b.owner === this.players[0])
        return this.finish(true, 'One-two complete!')
      if (b.owner === this.players[1] || this.time > 2.5)
        return this.finish(false, 'Tap twice before the pass arrives.')
    }
    if (index === 1) {
      if (b.kind === 'Skyfall') this.launched = true
      if (this.launched && this.time > 1.15) return this.finish(true, 'Skyfall off the wake!')
      if (!this.launched && this.time > 0.76)
        return this.finish(false, 'Try again. Release in the gold zone.')
    }
    if (index === 2) {
      if (this.stats.volleys[0] > this.startVolleys && this.time > 1.15)
        return this.finish(true, 'Breaker on the volley!')
      if (this.player.stun || this.time > 1.6)
        return this.finish(false, 'Meet the ball just as it reaches the ring.')
    }
    if (index === 3) {
      if (!this.resultShot && !b.owner) this.resultShot = { perfect: b.perfect }
      if (this.phase === 'goal' && this.lastGoal.team === 0 && this.lastGoal.perfect)
        return this.finish(true, 'Perfect Cyclone!')
      if (this.phase === 'goal' || b.owner?.keeper || b.vx < 0 || this.time > 2.7)
        return this.finish(
          false,
          this.resultShot?.perfect
            ? 'Aim for a corner to beat the keeper.'
            : 'Release in the gold window for a perfect shot.'
        )
    }
  }
}
