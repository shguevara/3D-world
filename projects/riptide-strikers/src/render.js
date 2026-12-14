import { panorama } from './panorama.js'
import { fieldLights, routeGuide, pyros } from './venue-art.js'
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
  const skies = [images[0]]
  const grounds = [stadium(images[0])]
  const sky = (id) => skies[id] ?? (skies[id] = panorama(id))
  const ground = (id) => grounds[id] ?? (grounds[id] = stadium(sky(id), id))
  return { ground, sky, heads: images[1] }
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
    const { heads } = art
    const background = art.ground(g.venue)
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
    atmosphere(c, still ? 0 : t, still, g.venue)
    fieldLights(c, g, still ? 0 : t, still)
    swell(c, g.tide, still ? 0 : t)
    wakes(c, g, still ? 0 : t)
    const list = [...(g.active || g.players)].sort((p, q) => p.y - q.y)
    for (const p of list) shadow(c, p, p === g.player, t)
    aimMarkers(c, g, pad, still ? 0 : t)
    routeGuide(c, g, still ? 0 : t)
    windups(c, g, still ? 0 : t)
    fx.drawTrail(c)
    for (const p of list) {
      const pose =
        g.phase === 'goal' ? (p.team === g.lastGoal.team ? g.wait * 1.7 + p.id * 0.11 : -1) : 0
      runner(c, p, heads, t, pose)
    }
    fx.draw(c)
    pyros(c, g, still)
    // Let the ball carry into the net, then recoil without modifying play.
    if (!still && g.phase === 'goal') {
      const age = 2.32 - g.wait
      const q = g.lastGoal.crossing,
        d = q.x > 0 ? 1 : -1
      const flex = (1 - Math.exp(-age * 21)) * (38 + 32 * Math.sin(age * 20) * Math.exp(-age * 4))
      const z =
        q.z * Math.max(0, 1 - age * 2.8) + Math.abs(Math.sin(age * 12)) * 23 * Math.exp(-age * 2.3)
      football(
        c,
        { ...g.ball, x: q.x + d * flex, z, angle: g.ball.angle + Math.min(age, 0.4) * d * 10 },
        t
      )
    } else football(c, g.ball, t)
    for (const p of list) marker(c, p, p === g.player, t, g.bankAim && p === g.player)
    c.restore()
    hud(c, g, heads, t, fx, pad)
  }
}
