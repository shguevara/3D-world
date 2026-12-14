import { stadium, atmosphere } from './arena.js'
import { runner, marker, shadow, football } from './actors.js'
import { Effects, aimMarkers, wakes, swell, windups } from './effects.js'
import { hud } from './hud.js'

export async function loadArt() {
  const images = ['assets/bay.png', 'assets/heads.png'].map((name) => {
    const img = new Image()
    img.src = name
    return img
  })
  await Promise.all([
    ...images.map((i) => i.decode()),
    document.fonts.load('900 24px Impacto'),
    document.fonts.load('700 16px Barlow')
  ])
  return { background: stadium(images[0]), heads: images[1], bay: images[0] }
}

export class Renderer {
  constructor(canvas, art) {
    this.c = canvas.getContext('2d', { alpha: false })
    this.art = art
    this.reset()
  }
  reset() {
    this.fx = new Effects()
    this.t = 0
  }
  paint(g, dt, events, still = false, pad = false) {
    const { c, fx, art } = this
    const { heads, background } = art
    this.t += dt
    const t = this.t
    for (const e of events) fx.event(e, still)
    fx.step(g, dt, still)
    c.save()
    if (fx.shake > 0 && !still) {
      c.translate(-9 + fx.shake * (Math.random() - 0.5), -5 + fx.shake * (Math.random() - 0.5))
      c.scale(1.012, 1.012)
    }
    c.drawImage(background, 0, 0)
    atmosphere(c, still ? 0 : t, still)
    swell(c, g.tide, still ? 0 : t)
    wakes(c, g, still ? 0 : t)
    const list = [...(g.active || g.players)].sort((p, q) => p.y - q.y)
    for (const p of list) shadow(c, p, p === g.player, t)
    aimMarkers(c, g, pad, still ? 0 : t)
    windups(c, g, still ? 0 : t)
    fx.drawTrail(c)
    for (const p of list) {
      const pose =
        g.phase === 'goal' ? (p.team === g.lastGoal.team ? g.wait * 1.7 + p.id * 0.11 : -1) : 0
      runner(c, p, heads, t, pose)
    }
    fx.draw(c)
    football(c, g.ball, t)
    for (const p of list) marker(c, p, p === g.player, t)
    c.restore()
    hud(c, g, heads, t, fx, pad)
  }
}
