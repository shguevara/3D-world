import { decide } from '../src/ai.js'
export function pilot(g) {
  if (!g.chasers || g.phase !== 'play') return
  return decide(g, g.player)
}
