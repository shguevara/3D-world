import { localCup } from './cup.js'
import { tour, posters } from './menus.js'
import { Match } from './match.js'
import { STEP } from './roster.js'
import { Renderer, loadArt } from './render.js'
import { Input } from './input.js'
import { Sound } from './audio.js'
import { guide, settings, pause, results, svg } from './menus.js'
import { Highlights } from './highlights.js'
import { Replay } from './replay.js'
import { Practice } from './practice.js'
const $ = (s) => document.querySelector(s)
const menu = $('#homeScreen'),
  pitch = $('#pitch'),
  tools = $('#tools'),
  overlay = $('#overlay'),
  dialog = $('#dialog')
const prefs = {
  sound: true,
  music: true,
  still: matchMedia('(prefers-reduced-motion: reduce)').matches
}
try {
  Object.assign(prefs, JSON.parse(localStorage.getItem('riptide-settings') || '{}'))
} catch {}
const cup = localCup()
let stop = cup.next
const sound = new Sound(prefs)
const input = new Input()
let g,
  renderer,
  acc = 0,
  last = 0,
  loading = false,
  modal = '',
  stack = [],
  frozen = false
const art = loadArt()
const test = new URLSearchParams(location.search).has('test')
let history = new Highlights(),
  replay = null
const running = () => g && !modal && !replay
function gameStep(command) {
  const start = g.eventId
  g.step(command)
  if (!g.practice) {
    if (g.eventId > start && (g.phase === 'goal' || g.phase === 'play'))
      for (const e of g.events.slice(start - g.eventId)) history.cues.push(e.name)
    history.sample(g)
  }
}
function showReplay() {
  if (replay || !g || !history.clips.length) return
  const origin = modal
  input.clear()
  overlay.hidden = tools.hidden = $('#goalReplay').hidden = true
  document.activeElement?.blur()
  replay = new Replay($('#review'), renderer, sound, history.clips, prefs.still, () => {
    replay.dispose()
    replay = null
    display(origin)
    renderer.paint(g, 0, [], prefs.still, input.usingPad)
    $('#goalReplay').hidden = !!origin || g.phase !== 'goal'
  })
}
const toggleIcon = (act, icon, label, key) => {
  const button = $('#tools [data-act="' + act + '"]')
  button.innerHTML = svg(icon)
  button.ariaLabel = label
  button.title = label + ' (' + key + ')'
}
function sync() {
  document.body.classList.toggle('still', prefs.still)
  toggleIcon(
    'sound',
    prefs.sound ? 'sound' : 'mute',
    prefs.sound ? 'Mute sound' : 'Unmute sound',
    'M'
  )
  toggleIcon(
    'full',
    document.fullscreenElement ? 'shrink' : 'expand',
    document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen',
    'F'
  )
  sound.sync()
  try {
    localStorage.setItem('riptide-settings', JSON.stringify(prefs))
  } catch {}
}
sync()
for (let i = 0; i < 40; i++) {
  const a = document.createElement('i')
  a.style.cssText =
    'left:' +
    Math.random() * 100 +
    '%;top:' +
    Math.random() * 108 +
    '%;--s:' +
    (i % 3 === 0 ? 0.9 : Math.random() * 0.39 + 0.1) +
    ';animation-delay:-' +
    Math.random() * 5 +
    's;animation-duration:' +
    (Math.random() * 3 + 2) +
    's'
  $('.foam').append(a)
}
function focusables() {
  return [...(modal ? dialog : menu).querySelectorAll('button')]
}
function display(next = '', focus) {
  modal = next
  overlay.hidden = !next
  menu.hidden = !!g
  pitch.hidden = !g
  tools.hidden = !!next
  document.body.classList.toggle('match', !!g)
  $('#tools [data-act=pause]').hidden = !g
  $('#tools [data-act=settings]').hidden = !!g
  const hasFilm = !!history.clips.length
  if (next === 'cup') {
    if (!focus) focus = 'race'
    art.then((a) => {
      if (modal === 'cup') posters(dialog, a)
    })
  }
  document.body.classList.toggle('tour', next === 'cup')
  $('#goalReplay').hidden = !!next || !g || g.phase !== 'goal'
  dialog.className =
    next === 'cup'
      ? 'tour-panel'
      : next === 'results' && g.cup
        ? 'round-panel'
        : next === 'guide'
          ? ''
          : 'compact' + (hasFilm && ['pause', 'results'].includes(next) ? ' with-film' : '')
  menu.inert = !!next
  dialog.innerHTML =
    next === 'cup'
      ? tour(cup, stop, input.usingPad)
      : next === 'guide'
        ? guide(input.usingPad)
        : next === 'settings'
          ? settings(prefs)
          : next === 'pause'
            ? pause(hasFilm, g.practice)
            : next === 'results'
              ? results(g, hasFilm, cup)
              : ''
  dialog.scrollTop = 0
  input.clear()
  acc = 0
  last = performance.now()
  if (next) {
    const target = focus ? dialog.querySelector('[data-act="' + focus + '"]') : focusables()[0]
    target?.focus({ preventScroll: true })
  } else document.activeElement?.blur()
}
function pauseMatch() {
  if (replay) {
    replay.setPlaying(false)
    return
  }
  if (!running() || g.phase === 'result') return
  stack = []
  display('pause')
}
async function start(practice = false, venue = 0, inCup = false, exhibition = false) {
  if (loading) return
  loading = true
  try {
    if (!renderer) renderer = new Renderer($('#field'), await art)
    g = practice ? new Practice() : new Match(Date.now(), venue, inCup)
    g.exhibition = exhibition
    renderer.art.ground(venue)
    history = new Highlights()
    if (!practice) history.sample(g)
    stack = []
    renderer.reset()
    sound.beat = 0
    sound.next = 0
    display()
    render(0)
  } catch (err) {
    $('#announce').textContent = 'Unable to load the stadium. Please reload.'
    console.error(err)
  } finally {
    loading = false
  }
}
function action(act) {
  sound.wake()
  if (act !== 'sound' && act !== 'continue') sound.event('click')
  if (/^stop[012]$/.test(act)) {
    stop = Number(act.slice(-1))
    display('cup', 'race')
    return
  }
  switch (act) {
    case 'cup':
      g = null
      history = new Highlights()
      stack = []
      stop = cup.next
      display('cup')
      break
    case 'race':
      start(false, stop, stop === cup.next, stop !== cup.next)
      break
    case 'continue':
      action('cup')
      break
    case 'practice':
      start(true)
      break
    case 'replay':
      showReplay()
      break
    case 'play':
      start()
      break
    case 'restart':
    case 'rematch':
      start(act === 'restart' && g?.practice, g?.venue, g?.cup, g?.exhibition)
      break
    case 'guide':
    case 'settings':
      stack.push(modal)
      display(act)
      break
    case 'back':
      if (modal === 'cup') action('title')
      else display(stack.pop() || '')
      break
    case 'resume':
      display()
      break
    case 'pause':
      if (modal === 'pause') display()
      else pauseMatch()
      break
    case 'title':
      g = null
      history = new Highlights()
      stack = []
      display()
      break
    case 'sound':
    case 'still':
    case 'music':
      prefs[act] = !prefs[act]
      sync()
      sound.wake()
      if (prefs.sound && act === 'sound') sound.event('click')
      if (modal === 'settings') display('settings', act)
      break
    case 'full':
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
      else document.documentElement.requestFullscreen?.().catch(() => {})
      break
  }
}
function navigate(key) {
  if (replay) {
    replay.action(
      { enter: 'play', escape: 'close', pause: 'close', up: 'prev', down: 'next' }[key] || key
    )
    return
  }
  if (modal === 'cup') {
    if (['left', 'right'].includes(key)) {
      action('stop' + ((stop + (key === 'left' ? 2 : 1)) % 3))
      return
    }
    if (key === 'escape' || key === 'pause') {
      action('title')
      return
    }
  }
  if (['left', 'right'].includes(key)) return
  if (key === 'escape' || key === 'pause') {
    if (modal === 'results') return
    if (modal === 'guide' || modal === 'settings') action('back')
    else if (g) action('pause')
    return
  }
  const items = focusables(),
    i = items.indexOf(document.activeElement)
  if (key === 'enter') {
    const focused = document.activeElement
    if (focused.tagName === 'BUTTON') focused.click()
    else items[0]?.click()
  } else if (items.length) {
    const direction = key === 'up' ? -1 : 1
    items[i === -1 ? 0 : (i + direction + items.length) % items.length].focus()
  }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b?.dataset.act) return
  action(b.dataset.act)
  if (!modal) b.blur()
})
overlay.addEventListener('click', (e) => {
  if (e.target === overlay && ['guide', 'settings'].includes(modal)) action('back')
})
document.addEventListener('fullscreenchange', sync)
window.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return
  const code = e.code
  if (code !== 'Tab') sound.wake()
  if (replay && !['KeyM', 'KeyF', 'Enter', 'Tab'].includes(code)) {
    e.preventDefault()
    if (!e.repeat || code === 'ArrowLeft' || code === 'ArrowRight') replay.key(code)
    return
  }
  if (!replay && code === 'KeyR' && !e.repeat && !['guide', 'settings'].includes(modal)) {
    showReplay()
    return
  }
  if (replay && code === 'Enter') {
    if (document.activeElement?.tagName !== 'BUTTON') replay.action('play')
    return
  }
  if (['Escape', 'KeyP', 'KeyF', 'KeyM'].includes(code)) {
    e.preventDefault()
    if (!e.repeat) {
      if (code === 'KeyM') action('sound')
      else if (code === 'KeyF') action('full')
      else navigate('escape')
    }
    return
  }
  if (!running()) {
    if (modal === 'cup' && ['ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault()
      if (!e.repeat) navigate(code === 'ArrowLeft' ? 'left' : 'right')
      return
    }
    if (code === 'Tab' && modal) {
      e.preventDefault()
      navigate(e.shiftKey ? 'up' : 'down')
    }
    if (['ArrowUp', 'ArrowDown', 'Enter', 'Space'].includes(code)) {
      e.preventDefault()
      if (!e.repeat) navigate(code === 'ArrowUp' ? 'up' : code === 'ArrowDown' ? 'down' : 'enter')
    }
    return
  }
  if (code === 'Enter' && document.activeElement?.tagName === 'BUTTON') return
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code))
    e.preventDefault()
  if (!e.repeat) input.key(code, true)
})
window.addEventListener('keyup', (e) => input.key(e.code, false))
window.addEventListener('blur', pauseMatch)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseMatch()
})

function render(dt) {
  const events = g.events.splice(0)
  for (const e of events) {
    sound.event(e.name)
    if (e.name === 'goal' && !g.practice)
      $('#announce').textContent = 'Goal! Suns ' + g.score[0] + ', Orcas ' + g.score[1]
  }
  renderer.paint(g, dt, events, prefs.still, input.usingPad)
  $('#goalReplay').hidden = g.practice || g.phase !== 'goal' || !!modal
  sound.play(g)
  if (g.phase === 'result') {
    if (g.cup) {
      cup.record(g)
      if (g.score[0] > g.score[1] && g.venue === 2) sound.event('champion')
    }
    display('results')
  }
}
function tick(now) {
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000))
  last = now
  input.poll(running(), navigate, !!replay)
  if (replay) {
    replay.tick(dt)
    requestAnimationFrame(tick)
    return
  }
  if (running() && !frozen) {
    acc += dt
    while (acc >= STEP) {
      gameStep(input.consume())
      acc -= STEP
    }
    render(dt)
  }
  requestAnimationFrame(tick)
}
requestAnimationFrame(tick)
if (test) {
  // Test harness drives the same simulation, controls and renderer as live play.
  window.gameTest = {
    get game() {
      return g
    },
    get renderer() {
      return renderer
    },
    get film() {
      return replay
    },
    get clips() {
      return history.clips
    },
    get modal() {
      return modal
    },
    get audio() {
      return sound
    },
    input,
    action,
    render,
    freeze(v) {
      frozen = v
    },
    reset(seed, venue = 0, inCup = false) {
      g = new Match(seed, venue, inCup)
      history = new Highlights()
      history.sample(g)
      renderer.reset()
      display()
      render(0)
    },
    advance(n, control, drawEvery = 0) {
      for (let i = 0; i < n; i++) {
        if (!running()) break
        gameStep(control ? control(g, i) : input.consume())
        if (drawEvery && i % drawEvery === drawEvery - 1) render(STEP * drawEvery)
      }
      if (running()) render(STEP * (drawEvery ? n % drawEvery : n))
    }
  }
}
