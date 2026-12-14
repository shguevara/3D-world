import { venues } from './venues.js'
import { TEAMS } from './roster.js'
export const svg = (name) => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>'
const button = (action, icon, name, primary = false) =>
  '<button data-act="' +
  action +
  '" class="action ' +
  (primary ? 'primary' : 'secondary') +
  '">' +
  svg(icon) +
  name +
  '</button>'
const header = (title, back = true) =>
  '<h2 id="heading">' +
  title +
  '</h2>' +
  (back
    ? '<button class="square close" data-act="back" aria-label="Back">' + svg('back') + '</button>'
    : '')
const controls = [
  ['Move & aim', 'WASD / ↑ ← ↓ →', 'Left stick'],
  ['Pass / switch', 'J', 'A'],
  ['Lofted pass', 'Shift + J', 'LB + A'],
  ['Bank shot', 'Shift + K', 'LB + X'],
  ['Shoot / volley', 'K', 'X'],
  ['Slide / ride', 'Space', 'B'],
  ['Pause', 'Esc', 'Start']
]
export function guide(pad) {
  return (
    header('How to Play') +
    '<div class="split"><div class="keys">' +
    controls
      .map(([action, key, btn]) => '<div>' + action + '<kbd>' + (pad ? btn : key) + '</kbd></div>')
      .join('') +
    '</div>' +
    '<div><h3>Follow the yellow marker</h3><p>You’re the red Suns. Attack right for 90 seconds. Tied at the whistle? Next goal wins.</p>' +
    '<p class="note">Aim up or down for the corners. Pass twice for a one-two. Tap shoot just before contact to volley. Fast returns trigger your special.</p></div></div>' +
    '<div class="guideBlock split"><div><h3>Carve a wake</h3><p>Slide and steer to draw a path or steal the ball. Tap shoot on your ride to finish. Time it in the gold zone for a special.</p></div>' +
    '<div><h3>Steal the current</h3><p>Either team can feed a low ball into a wake. Cross two for a relay, or lob over them. Surges turn wakes gold for extra speed.</p></div></div>' +
    '<div class="guideBlock"><h3>Hold shoot for a special</h3><p>Release in the gold zone for extra power. Watch for a defender’s ! before a slide.</p>' +
    '<div class="skills">' +
    [
      ['Kai · Cyclone', 'Bends around a block.'],
      ['Mika · Skyfall', 'Dives into a stunning splash.'],
      ['Bo · Breaker', 'Blasts through a defender.']
    ]
      .map(
        ([name, desc], i) =>
          '<div><span class="portrait" style="background-position:' +
          (i * 100) / 3 +
          '% 0"></span><b>' +
          name +
          '</b><p>' +
          desc +
          '</p></div>'
      )
      .join('') +
    '</div></div>'
  )
}
export function settings(prefs) {
  return (
    header('Settings') +
    [
      ['sound', 'Sound'],
      ['music', 'Music'],
      ['still', 'Reduced effects']
    ]
      .map(
        ([key, name]) =>
          '<button class="pref" data-act="' +
          key +
          '" aria-pressed="' +
          prefs[key] +
          '">' +
          name +
          '<b>' +
          (prefs[key] ? 'ON' : 'OFF') +
          '</b></button>'
      )
      .join('') +
    '<p class="note">Reduced effects turn off camera shake and flashes, and soften spray and background motion.</p>'
  )
}
export function pause(hasFilm, practice = false) {
  return (
    header('Paused', false) +
    '<div class="actions">' +
    button('resume', 'play', 'Resume', true) +
    (practice ? button('play', 'play', 'Play match') : '') +
    (hasFilm ? button('replay', 'camera', 'Goal replays') : '') +
    button('restart', 'restart', 'Restart') +
    button('guide', 'book', 'How to Play') +
    button('settings', 'gear', 'Settings') +
    button('title', 'home', 'Main menu') +
    '</div>'
  )
}
export function results(g, hasFilm, cup) {
  if (g.practice) {
    return (
      header('Practice clear!', false) +
      '<p class="result caps">All four drills complete</p>' +
      ['One-two', 'Wake finish', 'Return volley', 'Perfect Cyclone']
        .map(
          (name, j) =>
            '<div class="pref">' +
            name +
            '<span>' +
            g.attempts[j] +
            ' ' +
            (g.attempts[j] === 1 ? 'try' : 'tries') +
            '</span></div>'
        )
        .join('') +
      '<div class="actions">' +
      button('play', 'play', 'Play match', true) +
      button('practice', 'target', 'Practice again') +
      button('title', 'home', 'Main menu') +
      '</div>'
    )
  }
  if (g.cup) return roundResult(g, hasFilm, cup)
  const stat = (name, s, cls = '') =>
    '<div class="stat ' + cls + '"><b>' + s[0] + '</b>' + name + '<b>' + s[1] + '</b></div>'
  return (
    header(g.score[0] > g.score[1] ? 'Victory!' : 'Defeat', false) +
    '<div class="result caps">' +
    (g.extra ? 'Golden goal' : 'Full time') +
    '</div>' +
    stat(
      'VS',
      TEAMS.map((n) => n.toUpperCase()),
      'caps teams'
    ) +
    stat('–', g.score, 'caps score') +
    stat('Shots', g.stats.shots) +
    stat('Wake rides', g.stats.rides) +
    stat('Tackles', g.stats.tackles) +
    stat('Saves', g.stats.saves) +
    '<div class="actions">' +
    button('rematch', 'restart', 'Rematch', true) +
    (g.exhibition ? button('cup', 'cup', 'Tide Cup') : '') +
    (hasFilm ? button('replay', 'camera', 'Goal replays') : '') +
    button('title', 'home', 'Main menu') +
    '</div>'
  )
}

const trophy = '<img class="trophy" alt="" src="assets/trophy.svg">'
const place = ['Opener', 'Round two', 'Final']
function adapt(text, pad) {
  return pad ? text.replaceAll('Shift', 'LB').replace(/\bK\b/g, 'X') : text
}
export function tour(cup, selected, pad) {
  const e = venues[selected],
    done = cup.scores.length === 3
  const total = cup.titles
  const upcoming = selected === cup.next
  return (
    '<div class="cup-header">' +
    trophy +
    '<div>' +
    header('Tide Cup') +
    '<p>' +
    (done
      ? 'Cup won! Start another run or play any exhibition.'
      : 'Beat the Orcas at all three stops. Retry any loss.') +
    '</p></div>' +
    '<strong class="records">' +
    svg('cup') +
    total +
    ' ' +
    (total === 1 ? 'title' : 'titles') +
    '</strong></div>' +
    '<div class="stages">' +
    venues
      .map((v, i) => {
        const scored = cup.scores[i]
        const note = scored ? scored.join(' – ') + '  ✓' : i === cup.next ? 'UP NEXT' : place[i]
        return (
          '<button data-act="stop' +
          i +
          '" class="stage stage-' +
          i +
          '" aria-pressed="' +
          (i === selected) +
          '">' +
          '<canvas width="700" height="502" aria-hidden="true"></canvas>' +
          '<span class="stop">' +
          (i + 1) +
          '</span><span class="stage-flag">' +
          note +
          '</span>' +
          '<b>' +
          v.name +
          '</b><span class="stop-sub">' +
          v.hour +
          ' &nbsp; / &nbsp; ' +
          ['Wake relay', 'Fire banks', 'Skyways'][i] +
          '</span></button>'
        )
      })
      .join('') +
    '</div>' +
    '<div class="cup-bottom"><div class="scout"><span class="portrait" style="background-position:' +
    ((e.captain - 4) * 100) / 3 +
    '% 100%"></span><div>' +
    '<h3>' +
    e.subtitle +
    '</h3><p>' +
    adapt(e.tip, pad) +
    '</p></div></div>' +
    '<div class="launch">' +
    button(
      'race',
      upcoming ? 'cup' : 'play',
      upcoming
        ? done
          ? 'New cup'
          : selected === 2
            ? 'Play final'
            : 'Play round ' + (selected + 1)
        : 'Exhibition',
      true
    ) +
    '<p>' +
    (upcoming
      ? cup.persistent
        ? 'Wins save on this device'
        : 'Wins last until reload'
      : 'Practice without changing cup progress') +
    '</p></div></div>'
  )
}
export function posters(dialog, art) {
  for (const [i, canvas] of [...dialog.querySelectorAll('canvas')].entries()) {
    const c = canvas.getContext('2d')
    const [sx, sw] = [
      [0, 866],
      [170, 799],
      [1231, 878]
    ][i]
    c.drawImage(art.sky(i), sx, 26, sw, (sw * 502) / 700, 0, 0, 700, 502)
  }
}
function roundResult(g, hasFilm, cup) {
  const win = g.score[0] > g.score[1],
    champ = win && g.venue === 2
  const t = venues[g.venue]
  return (
    '<div class="round-wrap' +
    (champ ? ' champion' : '') +
    '">' +
    '<div class="round-art">' +
    (champ
      ? '<div class="prize">' + trophy + '</div>'
      : '<div class="star-player"><span class="portrait" style="background-position:' +
        ((win ? 0 : g.venue) * 100) / 3 +
        '% ' +
        (win ? 0 : 100) +
        '%"></span></div>') +
    '<div class="caps round-name">' +
    (champ ? 'Tide Cup' : t.name) +
    '</div>' +
    '<div class="cup-scores">' +
    venues
      .map(
        (e, i) =>
          '<div><span>' +
          e.name +
          '</span><b>' +
          (i < g.venue ? cup.scores[i]?.join(' – ') : i === g.venue ? g.score.join(' – ') : '—') +
          '</b></div>'
      )
      .join('') +
    '</div></div>' +
    '<div class="round-data"><span class="caps result">Tide Cup &nbsp; / &nbsp; ' +
    place[g.venue] +
    '</span>' +
    header(champ ? 'Champions!' : win ? 'Victory!' : 'Defeat', false) +
    '<div class="score-line"><b>Suns</b> ' +
    g.score.join(' – ') +
    ' <b>Orcas</b></div>' +
    '<p>' +
    (champ
      ? 'Three wins. The cup is yours!'
      : win
        ? 'Next up · ' + venues[g.venue + 1].name
        : 'Your place is safe. Try this round again.') +
    '</p>' +
    '<div class="actions">' +
    (champ
      ? button('cup', 'cup', 'View cup', true)
      : win
        ? button('continue', 'play', 'Next round', true)
        : button('rematch', 'restart', 'Retry', true)) +
    (hasFilm ? button('replay', 'camera', 'Goal replays') : '') +
    button('title', 'home', 'Main menu') +
    '</div></div></div>'
  )
}
