import './style.css'
import { Movement, FULL, PHASE, clock, train } from './movement.js'
import { Exhibition, layers, views } from './scene.js'
import { backdrop } from './backdrop.js'
import { icon } from './illustrations.js'
import { action } from './content.js'
import {
  chapters,
  components,
  phaseText,
  quiz,
  copy,
  overview,
  dataPanel,
  evidence,
  fallback,
  label,
  rows,
  datum,
} from './content.js'
const $ = (s) => document.querySelector(s)
const $$ = (s) => Array.from(document.querySelectorAll(s))
const model = new Movement()
const prefs = {
  reduce: matchMedia('(prefers-reduced-motion: reduce)').matches,
  contrast: false,
  diagram: false,
  quality: 'auto',
}
const reader = $('#reading'),
  modal = $('#dialog'),
  pop = $('#popover'),
  stage = $('#stage')
let ch = 0,
  tab = 'overview',
  selected = null,
  follow = -1,
  ex,
  problem = '',
  last,
  prior = '',
  values = {},
  uiState = '',
  hasFrame = false
let guess = null
const formatted = new Intl.NumberFormat('en-US')
function announce(text) {
  $('#announce').textContent = text
}
function hidePop() {
  pop.hidden = true
  $$('[data-pop]').forEach((b) => b.setAttribute('aria-expanded', 'false'))
}
function useChapter(index, initial = false) {
  ch = (index + 6) % 6
  selected = null
  follow = -1
  hidePop()
  $('#copy').innerHTML = copy(ch)
  document.body.dataset.chapter = ch
  const buttons = $$('button[data-chapter]')
  buttons.forEach((b, i) =>
    i === ch ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')
  )
  if (!initial && window.innerWidth <= 950)
    buttons[ch].scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' })
  if (ex) ex.go(ch, initial)
  read('overview')
  showAlternative()
  announce('Chapter ' + (ch + 1) + '. ' + chapters[ch][0].replace('<br>', ' '))
}
function choose(id) {
  if (!components[id]) return
  if (id === 'crown' && ch === 2 && ex?.parts.crown.visible && tab !== 'components') {
    doAction('wind')
    return
  }
  selected = id
  if (ch === 3 && train.some((r) => r[0] === id)) follow = train.findIndex((r) => r[0] === id)
  ex?.focus(id)
  read('components')
  announce(components[id][0] + '. ' + components[id][1])
}
function componentPanel() {
  const id = selected
  const i = train.findIndex((r) => r[0] === id)
  let extra = ''
  if (i >= 0) {
    const [, teeth, pinion, period] = train[i]
    extra =
      label('Synthetic gearing · Dial side') +
      rows([
        ['Wheel / pinion', teeth + ' / ' + (pinion || '—')],
        ['Mean period', period],
        ['Rotation', i % 2 ? '↻ Clockwise' : '↺ Anticlockwise'],
        ['Travel', datum('angle')],
      ])
    if (i < 4)
      extra +=
        '<button class="link" data-part="' +
        train[i + 1][0] +
        '">Drives the ' +
        train[i + 1][0] +
        ' pinion · ×' +
        teeth / train[i + 1][2] +
        icon('ArrowRight') +
        '</button>'
  }
  if (['spring', 'crown', 'arbor', 'ratchet'].includes(id))
    extra += '<div class="actions">' + action('wind', 'Wind the crown', 'RotateCw') + '</div>'
  return (
    (id
      ? '<div class="inspection"><h2>' +
        components[id][0] +
        '</h2><p>' +
        components[id][1] +
        '</p>' +
        extra +
        '<div class="actions">' +
        action('context', 'Return to chapter', 'ChevronLeft') +
        '</div></div>'
      : '<h2>Explore the movement</h2><p>Choose a part to locate it on the watch and see its role.</p>') +
    '<div class="rule">' +
    label('Component index') +
    '<div class="component-list">' +
    Object.entries(components)
      .map(
        ([k, [title]]) =>
          '<button data-part="' +
          k +
          '" aria-pressed="' +
          (k === id) +
          '">' +
          title +
          icon('ChevronRight') +
          '</button>'
      )
      .join('') +
    '</div></div>'
  )
}
function read(name) {
  tab = name
  $$('.tabs button').forEach((b) => {
    b.setAttribute('aria-selected', b.dataset.tab === tab)
    b.tabIndex = b.dataset.tab === tab ? 0 : -1
  })
  reader.setAttribute('aria-labelledby', name)
  reader.innerHTML =
    name === 'overview' ? overview(ch) : name === 'components' ? componentPanel() : dataPanel()
  reader.scrollTop = 0
  if ($('#answer') && guess !== null) prediction(guess)
  refresh()
}
function showAlternative() {
  const alt = $('#alternative')
  const on = !!problem || prefs.diagram
  alt.hidden = !on
  stage.hidden = on
  $('#markers').hidden = on
  if (on) {
    alt.innerHTML =
      (problem ? '<div class="error">' + problem + ' ' + action('retry', 'Retry 3D') + '</div>' : '') +
      fallback(ch)
  } else ex?.resize()
  for (const b of $$('[data-pop]')) b.disabled = on
}
function updateLabels(s) {
  const marks = $('#markers')
  if (ex) {
    const glint =
      ex.visible.has('face') &&
      !ex.exploded &&
      Math.abs(ex.view[4] + 0.28) < 0.08 &&
      Math.abs(ex.view[3] + 0.262) < 0.045
    marks.toggleAttribute('data-glint', glint)
    if (glint) {
      const [x, y] = ex.glint()
      marks.style.setProperty('--gx', x + 'px')
      marks.style.setProperty('--gy', y + 'px')
    }
  }
  const separated = ex?.exploded
  const ids = selected
    ? [selected]
    : ch === 4
      ? ['entry', 'exit']
      : ch === 2
        ? ['click', 'arbor']
        : ch === 3
          ? ['barrel', 'fourth', 'escape']
          : []
  const desc = separated
    ? 'Separated layers'
    : selected
      ? 'Component detail'
      : ch === 1
        ? 'Movement cutaway'
        : ch === 2
          ? 'Winding cutaway'
          : ch === 3
            ? 'Synthetic gear train'
            : ch === 4
              ? 'Schematic contacts'
              : ''
  const key = [ids.join(), desc, ex?.visible.has('face'), ch, Math.cos(ex?.view[4] || 0) < 0].join('/')
  if (marks.dataset.key !== key) {
    marks.dataset.key = key
    marks.innerHTML =
      ids
        .map(
          (id) =>
            '<button class="marker" data-part="' + id + '"><span>' + components[id][0] + '</span></button>'
        )
        .join('') +
      (desc
        ? '<span class="scope">' +
          desc +
          (Math.cos(ex?.view[4] || 0) < 0 ? ' · Reverse' : ' · Dial side') +
          '</span>'
        : '') +
      (selected ? '<button class="back" data-do="context">' + icon('ChevronLeft') + 'Return</button>' : '')
  }
  if (!ex || marks.hidden) return
  const w = stage.clientWidth,
    h = stage.clientHeight
  for (const b of marks.querySelectorAll('.marker')) {
    const id = b.dataset.part,
      o = ex.parts[id]
    let visible = true
    for (let n = o; n; n = n.parent) if (!n.visible) visible = false
    const [x, y] = ex.position(id)
    b.hidden = !visible || x < 0 || x > w || y < 0 || y > h || ex.animating
    b.style.left = x + 'px'
    b.style.top = y + 'px'
    b.classList.toggle('left', x < w * 0.49)
    b.classList.toggle('flip', y < h * 0.2)
    b.classList.toggle('hot', !!selected || id === s.active.toLowerCase())
  }
}
function currentStatus(s) {
  if (s.pendingPreset) return 'Preset pending'
  if (s.status === 'pending') return 'Hold pending'
  if (s.stopped) return s.reserve ? 'Balance held' : 'Depleted'
  return s.mode === 'playing' ? 'Running' : s.mode === 'inspection' ? 'Inspecting' : 'Paused'
}
function prediction(n) {
  guess = n
  $('#answer').textContent =
    (n ? 'Correct. ' : 'Try holding the balance. ') +
    'A pallet keeps the escape wheel locked until the balance returns to unlock it.'
  $$('[data-guess]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.guess === n))
}
function refresh() {
  values = {}
  $$('[data-value]').forEach((e) => (values[e.dataset.value] ??= []).push(e))
  uiState = ''
  updateUI(model.snapshot(), true)
}
function value(key, v) {
  for (const el of values[key] || []) if (el.textContent !== String(v)) el.textContent = v
}
function updateUI(s, force = false) {
  const pct = (100 * s.reserve) / FULL,
    status = currentStatus(s)
  if (force || s.n !== prior.n || s.reserve !== prior.reserve) {
    value(
      'reserve',
      s.reserve < 1800
        ? s.reserve + ' releases'
        : '≈ ' + Number((s.reserve / 18000).toFixed(1)) + ' h (' + Math.round(pct) + '%)'
    )
    value('units', formatted.format(s.reserve))
    value('n', formatted.format(s.n))
    $$('.meter i').forEach((m) => (m.style.width = pct + '%'))
  }
  value('clock', clock(s.indicated))
  if (values.elapsed) value('elapsed', s.t.toFixed(2) + ' s')
  if (values.angle) value('angle', s.a[selected].toFixed(4) + '°')
  if (force || s.phase !== prior.phase || s.active !== prior.active) {
    value('phase', PHASE[s.phase])
    value('active', s.active + ' · ' + (s.locked ? 'Locked' : 'Released'))
    value('reason', phaseText[s.phase])
    $$('.phases i').forEach((p, i) => p.classList.toggle('lit', s.phase === i))
  }
  if (values.phase && $('#insetRoller')) {
    $('#insetRoller').setAttribute('transform', 'rotate(' + -s.balance * 153.55 + ' 0 19)')
    $('#insetFork').setAttribute('transform', 'rotate(' + s.fork * 10 + ' 0 -43)')
  }
  const key = [
    status,
    s.mode,
    s.speed,
    s.canWind,
    s.reserve > 0,
    s.status,
    s.pendingPreset,
    ex?.visible.has('face'),
    ex?.visible.has('bridges'),
    ex?.visible.has('display'),
  ].join('/')
  if (key !== uiState) {
    uiState = key
    const state = s.mode === 'playing' ? 'Pause' : 'Play'
    const btn = $('#toggle')
    const playLabel = s.stopped ? (s.reserve ? 'Restart mechanism' : 'Wind the crown') : state
    btn.title = playLabel
    btn.setAttribute('aria-label', playLabel)
    btn.innerHTML = icon(s.stopped ? (s.reserve ? 'RefreshCw' : 'RotateCw') : state)
    value('status', status)
    value('transport', s.mode + ' · ' + s.speed + '×')
    $$('[data-rate]').forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.rate) === s.speed))
    $$('[data-do="hold"]').forEach((b) => (b.disabled = s.status !== 'running'))
    $$('[data-do="wind"]').forEach((b) => (b.disabled = !s.canWind))
    $$('[data-do="empty"]').forEach((b) => (b.disabled = !s.reserve || s.pendingPreset))
    $$('[data-do="step"]').forEach((b) => (b.disabled = s.stopped))
    $$('[data-do="restart"]').forEach((b) => (b.disabled = !s.stopped || !s.reserve))
    $$('[data-do="face"]').forEach(
      (b) => (b.innerHTML = icon('Focus') + (ex?.visible.has('face') ? 'Show movement' : 'Show dial'))
    )
    $$('[data-do="motion"]').forEach(
      (b) =>
        (b.innerHTML =
          icon('Layers') + (ex?.visible.has('display') ? 'Hide motion works' : 'Show motion works'))
    )
    $$('[data-do="bridges"]').forEach(
      (b) => (b.innerHTML = icon('Layers') + (ex?.visible.has('bridges') ? 'Hide bridges' : 'Show bridges'))
    )
    const msg = s.pendingPreset
      ? 'Preset queued for the next safe lock.'
      : s.stopped
        ? s.reserve
          ? 'Restart from this lock to continue.'
          : 'Wind the crown, then restart.'
        : s.status === 'pending'
          ? 'Play or step to the next safe lock.'
          : s.mode === 'inspection'
            ? 'Step again or press Play to continue.'
            : 'Phase lengths and contact positions are illustrative.'
    value('instruction', msg)
    const notice = $('#notice')
    notice.hidden = !(s.stopped || s.status === 'pending' || s.pendingPreset)
    notice.innerHTML =
      status +
      ' · ' +
      msg +
      (s.stopped
        ? s.reserve
          ? action('restart', 'Restart')
          : action('wind', 'Wind')
        : s.mode !== 'playing'
          ? action('play', 'Play')
          : '')
    if (prior.status !== s.status) announce(status + '. ' + msg)
  }
  prior = s
}
function showPop(key) {
  const button = $('[data-pop="' + key + '"]')
  const was = button.getAttribute('aria-expanded') === 'true'
  hidePop()
  if (was) return
  pop.hidden = false
  pop.dataset.open = key
  button.setAttribute('aria-expanded', 'true')
  pop.innerHTML =
    '<div class="pop-title"><h3>' +
    (key === 'rotate' ? 'View controls' : 'Watch layers') +
    '</h3><button aria-label="Close controls" data-do="dismiss">' +
    icon('X') +
    '</button></div>' +
    (key === 'rotate'
      ? '<p class="small">Drag the watch or use the arrow keys in the scene. Scroll to zoom.</p><div class="tools">' +
        ['ChevronLeft', 'ChevronRight', 'ArrowUp', 'ArrowDown', 'ZoomIn', 'ZoomOut']
          .map(
            (k, i) =>
              '<button class="secondary" data-turn="' +
              i +
              '" aria-label="' +
              ['Rotate left', 'Rotate right', 'Tilt up', 'Tilt down', 'Zoom in', 'Zoom out'][i] +
              '">' +
              icon(k) +
              '</button>'
          )
          .join('') +
        '</div>' +
        action('home', 'Restore view', 'Focus')
      : '<div class="checks">' +
        Object.keys(layers)
          .map(
            (id, i) =>
              '<label><input type="checkbox" data-layer="' +
              id +
              '" ' +
              (ex?.visible.has(id) ? 'checked' : '') +
              '>' +
              [
                'Case & strap',
                'Crown',
                'Dial & hands',
                'Plate',
                'Bridges',
                'Barrel',
                'Winding',
                'Gear train',
                'Regulator',
                'Motion works',
              ][i] +
              '</label>'
          )
          .join('') +
        '</div><div class="actions">' +
        action('separate', ex?.exploded ? 'Reassemble' : 'Separate layers', 'Layers') +
        action('home', 'Restore') +
        '</div>')
  pop.querySelector('button').focus({ preventScroll: true })
}
function showModal(name) {
  hidePop()
  let body = evidence
  if (name === 'glossary')
    body =
      '<h2 id="dialog-title">Glossary</h2><label class="search">' +
      icon('Search') +
      '<input placeholder="Find a term" aria-label="Find a term" type="search"/></label><div id="gloss">' +
      [
        ...Object.values(components),
        ['Pallet', 'One of two jewels that alternately lock the escape wheel.'],
        ['Pinion', 'The smaller toothed member on a shaft.'],
        ['Escapement', 'The mechanism that meters the train and sustains the balance.'],
        ['Beat', 'One half of a full oscillation.'],
        ['Oscillator', 'The balance and hairspring together.'],
        ['Banking', 'The fork settles against its travel stop.'],
      ]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([n, t]) => '<details><summary>' + n + '</summary><p>' + t + '</p></details>')
        .join('') +
      '</div><p hidden id="none">No matching terms.</p>'
  if (name === 'settings')
    body =
      '<h2 id="dialog-title">Settings</h2><div class="options">' +
      [
        [
          'reduce',
          'Reduced motion',
          'Skip camera transitions. Use pause and phase stepping to inspect a still mechanism.',
        ],
        ['contrast', 'High contrast', 'Increase the contrast of text and controls.'],
        ['diagram', 'Text & diagram view', 'Follow the same movement without the 3D scene.'],
        ['quality', 'Lower resolution', 'Limit the scene to one pixel per CSS pixel.'],
      ]
        .map(
          ([key, title, text]) =>
            '<label><input type="checkbox" data-pref="' +
            key +
            '" ' +
            ((key === 'quality' ? prefs.quality === 'light' : prefs[key]) ? 'checked' : '') +
            '/><span><b>' +
            title +
            '</b>' +
            text +
            '</span></label>'
        )
        .join('') +
      '</div><p class="note">Use the chapter buttons to navigate. Space pauses or plays when focus is outside a control. All steps are silent.</p>' +
      action('reset', 'Reset experience', 'RotateCcw')
  if (name === 'quiz')
    body =
      '<h2 id="dialog-title">Check your understanding</h2><p>Follow one tick from the spring to the hands.</p><div id="quiz"></div>'
  modal.innerHTML =
    '<button class="close" aria-label="Close" data-do="close">' + icon('X') + '</button>' + body
  modal.showModal()
  modal.scrollTop = 0
  if (name === 'glossary') {
    const input = modal.querySelector('input')
    input.focus()
    input.oninput = () => {
      for (const d of $$('#gloss details'))
        d.hidden = !d.querySelector('summary').textContent.toLowerCase().includes(input.value.toLowerCase())
      $('#none').hidden = !!$('#gloss details:not([hidden])')
    }
  }
  if (name === 'quiz') question(0, 0)
}
function question(i, score) {
  const el = $('#quiz')
  if (i === quiz.length) {
    el.innerHTML =
      '<h3>' +
      score +
      ' of 4 correct</h3><p>The spring supplies the energy. The oscillator sets the rhythm. The escapement connects them, and the hands count the releases.</p><div class="actions">' +
      action('close', 'Keep exploring') +
      action('reset', 'Reset', 'RotateCcw') +
      '</div>'
    el.querySelector('button').focus()
    return
  }
  const [q, options, correct, why] = quiz[i]
  el.innerHTML =
    label('Question ' + (i + 1) + ' of 4') +
    '<h3>' +
    q +
    '</h3>' +
    options.map((o) => '<button class="choice">' + o + '</button>').join('') +
    '<div class="feedback" aria-live="polite"></div>'
  el.querySelector('button').focus()
  const choices = $$('.choice')
  choices.forEach(
    (button, j) =>
      (button.onclick = () => {
        choices.forEach((b) => (b.disabled = true))
        choices[correct].classList.add('right')
        const won = correct === j
        $('.feedback').innerHTML =
          '<p>' +
          (won ? 'Correct. ' : 'The answer is ' + options[correct].toLowerCase() + '. ') +
          why +
          '</p><button class="secondary">' +
          (i === 3 ? 'See results' : 'Next question') +
          icon('ArrowRight') +
          '</button>'
        const next = $('.feedback button')
        next.onclick = () => question(i + 1, score + Number(won))
        next.focus()
      })
  )
}
function doAction(id) {
  switch (id) {
    case 'next':
    case 'previous':
      useChapter(ch + (id === 'next' ? 1 : -1))
      break
    case 'play':
      if (model.stopped) {
        doAction(model.reserve ? 'restart' : 'wind')
        return
      }
      if (model.mode === 'playing') model.pause()
      else model.play()
      announce(model.mode)
      break
    case 'step':
      model.step()
      announce(PHASE[model.snapshot().phase] + '. ' + model.snapshot().active + ' pallet.')
      break
    case 'hold':
      model.hold()
      break
    case 'restart':
      model.restart()
      if (model.mode !== 'playing') announce('Restarted at lock. Press Play or advance a phase.')
      break
    case 'empty':
      model.nearEmpty()
      announce(model.safe ? 'Five releases left.' : 'Five releases will be set at the next safe lock.')
      break
    case 'wind':
      if (model.wind()) {
        announce('Crown wound. ' + Math.round((100 * model.reserve) / FULL) + ' percent reserve.')
        if (ex && !prefs.reduce)
          ex.winding = { time: performance.now(), from: prior.crown, start: prior.reserve }
      }
      break
    case 'reset':
      modal.close()
      model.reset()
      guess = null
      if (ex) ex.winding = null
      useChapter(0, true)
      announce('Experience reset.')
      break
    case 'face':
    case 'bridges':
    case 'motion':
      if (ex) {
        selected = null
        ex.changeLayer(id === 'motion' ? 'display' : id)
      }
      if (prefs.diagram || problem) {
        read('components')
      }
      break
    case 'follow':
      follow = (follow + 1) % train.length
      choose(train[follow][0])
      break
    case 'context':
    case 'home':
      hidePop()
      selected = null
      ex?.go(ch)
      read('overview')
      break
    case 'quiz':
      showModal('quiz')
      break
    case 'close':
      modal.close()
      break
    case 'full':
      if (document.fullscreenElement) document.exitFullscreen()
      else if (document.fullscreenEnabled) document.documentElement.requestFullscreen().catch(() => theatre())
      else theatre()
      break
    case 'dismiss':
      hidePop()
      break
    case 'separate':
      if (ex) {
        ex.exploded = !ex.exploded
        if (ex.exploded) {
          ex.visible = new Set(Object.keys(layers))
          const v = [...views[1]]
          v[4] = -0.82
          v[3] = -0.53
          v[6] = 8.7
          ex.aim(v)
        } else ex.go(ch)
        selected = null
        read('overview')
        hidePop()
      }
      break
    case 'retry':
      location.reload()
  }
  updateUI(model.snapshot())
}
function fullLabel(active) {
  $('[data-do="full"]').innerHTML =
    icon(active ? 'Minimize' : 'Maximize') + '<span>' + (active ? 'Exit' : 'Full Screen') + '</span>'
}
function theatre() {
  fullLabel(document.body.classList.toggle('theatre'))
}
document.addEventListener('fullscreenchange', () => fullLabel(!!document.fullscreenElement))
document.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!pop.contains(e.target) && !b?.dataset.pop) hidePop()
  if (!b) return
  const d = b.dataset
  if (d.do) doAction(d.do)
  if (d.tab) read(d.tab)
  if (d.part) choose(d.part)
  if (d.chapter) useChapter(+d.chapter)
  if (d.modal) showModal(d.modal)
  if (d.pop) showPop(d.pop)
  if (d.rate) {
    model.setSpeed(+d.rate)
    updateUI(model.snapshot())
    announce('Playback speed ' + d.rate + ' times.')
  }
  if (d.guess) prediction(+d.guess)
  if (d.turn) {
    const dir = [
      [-0.24, 0],
      [0.24, 0],
      [0, -0.24],
      [0, 0.24],
    ][+d.turn]
    if (dir) ex.orient(...dir)
    else ex.zoom(+d.turn === 4 ? 0.83 : 1.2)
  }
})
document.addEventListener('change', (e) => {
  const { pref, layer } = e.target.dataset
  if (pref) {
    prefs[pref] = pref === 'quality' ? (e.target.checked ? 'light' : 'auto') : e.target.checked
    document.body.classList.toggle('contrast', prefs.contrast)
    if (ex && prefs.reduce && ex.animating) ex.aim(ex.target, true)
    showAlternative()
  }
  if (layer && ex) {
    ex.changeLayer(layer)
    selected = null
    $$('[data-layer]').forEach((el) => (el.checked = ex.visible.has(el.dataset.layer)))
    if (tab === 'components') read(tab)
  }
})
document.addEventListener('keydown', (e) => {
  if (modal.open) return
  if (e.key === 'Escape') {
    if (!pop.hidden) {
      $('[data-pop="' + pop.dataset.open + '"]').focus()
      hidePop()
    } else if (selected) doAction('context')
    else if (document.body.classList.contains('theatre')) theatre()
  }
  if (e.key === ' ' && !e.target.closest('input,button,summary,a,select')) {
    e.preventDefault()
    doAction('play')
  }
  if (e.target.dataset.tab && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
    const all = $$('[data-tab]'),
      index = all.indexOf(e.target)
    const next = all[(index + (e.key === 'ArrowLeft' ? 2 : 1)) % 3]
    next.focus()
    read(next.dataset.tab)
  }
})
document.addEventListener('visibilitychange', () => (last = undefined))
function frame(now) {
  if (!document.hidden) {
    if (last !== undefined) model.update(Math.max(0, now - last) / 1000)
    last = now
    const s = model.snapshot()
    updateUI(s)
    if (ex && !prefs.diagram && !problem) {
      const redraw = ex.draw(s, now)
      if (redraw || !hasFrame) updateLabels(s)
    }
    hasFrame = true
  }
  requestAnimationFrame(frame)
}
async function start() {
  $$('[data-icon]').forEach((i) => (i.outerHTML = icon(i.dataset.icon)))
  $('#chapters').innerHTML = chapters
    .map(
      ([name], i) =>
        '<button data-chapter="' + i + '"><b>0' + (i + 1) + '</b><span>' + name + '</span></button>'
    )
    .join('')
  useChapter(0, true)
  backdrop($('#backdrop'))
  try {
    await Promise.allSettled([document.fonts.load('500 60px "Libre Baskerville"'), document.fonts.ready])
    ex = new Exhibition(stage, prefs, { select: choose })
    ex.go(ch, true)
    ex.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      problem = 'Graphics interrupted. The model continues in diagram view.'
      showAlternative()
      announce(problem)
    })
    ex.canvas.addEventListener('webglcontextrestored', () => {
      problem = ''
      showAlternative()
    })
    new ResizeObserver(() => {
      if (!stage.hidden && (stage.clientWidth !== ex.width || stage.clientHeight !== ex.height)) ex.resize()
    }).observe(stage)
    ex.draw(model.snapshot(), performance.now())
    updateLabels(model.snapshot())
  } catch (error) {
    console.warn('Graphics unavailable', error)
    problem = '3D is unavailable. The live model and chapter controls still work.'
    showAlternative()
  }
  $('#loading').hidden = true
  if (location.search.includes('qa'))
    window.qa = {
      snapshot: () => model.snapshot(),
      info: () =>
        ex
          ? {
              ...ex.renderer.info.render,
              ratio: ex.renderer.getPixelRatio(),
              api: ex.renderer.getContext().getParameter(7938),
            }
          : null,
      context: () => ex.renderer.getContext(),
      project: (id) => ex.position(id),
    }
  requestAnimationFrame(frame)
}
start()
