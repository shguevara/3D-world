import { icon, diagram, rollerInset } from './illustrations.js'
import { PHASE, train } from './movement.js'

export const chapters = [
  [
    'The Mystery<br>of Time',
    'The Journey<br>of a Tick',
    'How does a spring<br>keep time?',
    'Explore the miniature machine inside a mechanical watch and discover how stored energy becomes precise time.',
    'Reveal the movement',
    'next',
    'Play',
  ],
  [
    'Beneath<br>the Dial',
    'Beneath<br>the Dial',
    'What lies behind<br>the hands?',
    'With the dial lifted away, trace four systems that work together to keep the hands moving.',
    'Explore the barrel',
    'next',
    'ArrowRight',
  ],
  [
    'Capturing<br>Energy',
    'Capturing<br>Energy',
    'Where does the<br>power come from?',
    'Turn the crown to wind the mainspring. Watch its coils tighten as the reserve rises.',
    'Wind the crown',
    'wind',
    'RotateCw',
  ],
  [
    'The<br>Transmission',
    'The<br>Transmission',
    'How does motion<br>travel?',
    'Follow the large wheel on each shaft to the small pinion on the next. Each pair reverses direction and changes speed.',
    'Follow the train',
    'follow',
    'ArrowRight',
  ],
  [
    'Inside<br>a Tick',
    'Inside<br>a Tick',
    'What holds the<br>train back?',
    'Step through a release. The balance unlocks the train, then receives a push that sustains its swing.',
    'Advance phase',
    'step',
    'StepForward',
  ],
  [
    'Energy<br>Becomes Time',
    'Energy<br>Becomes Time',
    'How many ticks<br>make a minute?',
    'Five releases mark a second. After 300, the small hand has made one turn and the minute hand has moved six degrees.',
    'Take the self-check',
    'quiz',
    'Check',
  ],
]
export const components = {
  case: [
    'Case',
    'The metal shell surrounds the movement. Its shape and finish are original to this reconstruction.',
  ],
  strap: ['Strap', 'The stitched leather band attaches to the case at the lugs.'],
  dial: ['Dial', 'The main dial shows hours and minutes. The smaller dial at nine o’clock shows seconds.'],
  hands: [
    'Hands',
    'The minute hand rides on the cannon pinion. The hour wheel carries the shorter hand. Small seconds comes from the fourth wheel.',
  ],
  crown: [
    'Crown',
    'Turn the crown to wind the movement through the stem. One action adds up to 10% of the illustrated reserve.',
  ],
  stem: ['Stem', 'Carries rotation from the external crown into the winding mechanism.'],
  winding: ['Winding pinion', 'Carries motion from the stem to the crown wheel in the winding position.'],
  sliding: [
    'Sliding pinion',
    'Couples the stem to the winding pinion. This model stays in the winding position.',
  ],
  crownWheel: ['Crown wheel', 'Transmits the winding motion to the ratchet wheel.'],
  ratchet: [
    'Ratchet wheel',
    'Turns the barrel arbor during winding. The click prevents it from turning back.',
  ],
  click: ['Click', 'A retaining lever holds the ratchet wheel against the pull of the spring.'],
  clickSpring: ['Click spring', 'Biases the click toward the teeth of the ratchet wheel.'],
  arbor: ['Barrel arbor', 'The winding shaft inside the barrel turns the inner end of the mainspring.'],
  spring: [
    'Mainspring',
    'A long coiled strip stores mechanical energy as it is wound. As it relaxes, it turns the barrel drum.',
  ],
  barrel: [
    'Barrel drum',
    'The toothed drum encloses the mainspring and drives the centre pinion. It can turn separately from the winding arbor.',
  ],
  centre: [
    'Centre wheel',
    'The barrel drives its pinion. The wheel turns once per hour on average and carries the motion toward the third pinion.',
  ],
  third: [
    'Third wheel',
    'The intermediate shaft connects the centre and fourth wheels. Its pinion and wheel turn together.',
  ],
  fourth: [
    'Fourth wheel',
    'One turn per minute drives the small-seconds hand at nine o’clock. The wheel also drives the escape pinion.',
  ],
  escape: ['Escape wheel', 'The last wheel in the train advances in steps between alternating pallet locks.'],
  fork: [
    'Pallet fork',
    'A lever between escape wheel and balance. Its two pallet jewels take turns arresting the wheel.',
  ],
  entry: [
    'Entry pallet',
    'One of two locking jewels. After its release, the wheel advances toward the exit pallet.',
  ],
  exit: ['Exit pallet', 'The opposite jewel arrests the escape wheel and releases it on the return swing.'],
  roller: [
    'Roller & impulse jewel',
    'The roller follows the balance. Its jewel moves the fork to unlock the train and receives the returning impulse.',
  ],
  balance: [
    'Balance wheel',
    'With the hairspring, this wheel sets the rhythm. The escapement supplies an impulse to sustain the swing.',
  ],
  hairspring: [
    'Hairspring',
    'A fine spring provides a restoring torque to the balance. The outer end stays fixed as the inner end moves.',
  ],
  cannon: [
    'Cannon pinion',
    'Coupled to the centre shaft during running, this pinion carries the minute hand.',
  ],
  intermediate: [
    'Minute wheel',
    'In this model the cannon drives a 36-tooth wheel through 12 teeth. Its 10-leaf pinion drives a 40-tooth hour wheel. The reductions multiply to 12.',
  ],
  hourWheel: [
    'Hour wheel',
    'The final reduction turns the hour hand once for every twelve turns of the minute hand.',
  ],
  plate: [
    'Main plate',
    'The foundation of the movement locates the pivots. Shaft positions here are illustrative.',
  ],
  bridges: [
    'Bridges',
    'Supports over the wheels keep pivots in place. Hiding them lets you see the moving train.',
  ],
}
export const phaseText = [
  'The returning balance moves the fork through the roller jewel. The active pallet unlocks.',
  'An escape tooth pushes the fork. The fork returns energy to the balance through the impulse jewel.',
  'The tooth leaves the pallet. The escape wheel travels the short distance to the other lock.',
  'The other pallet catches the wheel. One release is counted as the fork settles against its stop.',
  'The train stays locked while the balance swings out and returns. The next release uses the opposite pallet.',
]
export const quiz = [
  [
    'Where does winding store energy?',
    ['In the mainspring', 'In the hands', 'In the dial'],
    0,
    'The coiled mainspring turns the barrel as it relaxes.',
  ],
  [
    'What prevents the train from unwinding freely?',
    ['The display hands', 'Alternating pallet locks', 'The crown alone'],
    1,
    'The pallets catch the escape wheel after each controlled release.',
  ],
  [
    'What sets the timing of each release?',
    ['The barrel diameter', 'The hour wheel', 'The balance and hairspring'],
    2,
    'The oscillator unlocks the train and receives a sustaining impulse through the fork.',
  ],
  [
    'Which part carries the small-seconds hand?',
    ['The fourth wheel', 'The cannon pinion', 'The balance wheel'],
    0,
    'The fourth wheel turns once per minute on average. The cannon pinion carries minutes.',
  ],
]
export const label = (text) => '<div class="eyebrow">' + text + '</div>'
export const datum = (id) => '<span data-value="' + id + '"></span>'
export const rows = (items) =>
  '<dl>' + items.map(([l, v]) => '<div><dt>' + l + '</dt><dd>' + v + '</dd></div>').join('') + '</dl>'
export const action = (id, txt, symbol = '') =>
  '<button class="secondary" data-do="' + id + '">' + (symbol ? icon(symbol) : '') + txt + '</button>'
export function copy(ch) {
  const wrap = (t) => t.replaceAll('<br>', ' <br>')
  const [, title, question, desc, button, id, i] = chapters[ch]
  return (
    label(ch === 0 ? 'Mechanical Intelligence' : 'Chapter 0' + (ch + 1) + ' &nbsp; / &nbsp; 06') +
    '<h1>' +
    wrap(title) +
    '</h1><h2>' +
    wrap(question) +
    '</h2><p>' +
    desc +
    '</p>' +
    '<button class="primary" data-do="' +
    id +
    '">' +
    icon(i) +
    button +
    '</button>' +
    '<button class="disclosure" data-modal="evidence"><span>Educational reconstruction <br>based on ETA 6497-1.</span>' +
    icon('Info') +
    '</button>'
  )
}
export function overview(ch) {
  switch (ch) {
    case 0:
      return (
        '<h2>A mechanical timekeeper</h2><p>A mechanical watch stores energy, transmits it through gears, and releases it in small steps. A vibrating oscillator keeps a steady rhythm.</p>' +
        diagram() +
        '<div class="rule">' +
        label('In this experience you will') +
        '<ul class="lessons">' +
        [
          'See how energy is stored and replenished.',
          'Follow the motion through the gear train.',
          'Discover how the escapement and balance regulate time.',
        ]
          .map((s) => '<li>' + icon('CircleCheck') + s + '</li>')
          .join('') +
        '</ul></div>'
      )
    case 1:
      return (
        '<h2>Four working systems</h2><p>Select a system to see where it sits in the movement. The plate and bridges keep the shafts aligned.</p><div class="systems">' +
        [
          ['spring', 'Storage', 'The wound mainspring turns the barrel.'],
          ['third', 'Transmission', 'Wheels carry motion across the plate.'],
          ['fork', 'Regulation', 'The escapement meters the release.'],
          ['cannon', 'Indication', 'The motion works turn the hands.'],
        ]
          .map(
            ([id, h, p], i) =>
              '<button data-part="' +
              id +
              '"><b>0' +
              (i + 1) +
              '</b><span><strong>' +
              h +
              '</strong>' +
              p +
              '</span>' +
              icon('ChevronRight') +
              '</button>'
          )
          .join('') +
        '</div><div class="actions">' +
        action('bridges', 'Hide bridges', 'Layers') +
        action('face', 'Show dial', 'Focus') +
        '</div><p class="note">Cutaway view · Supports can be hidden for inspection. The movement needs them to run.</p>'
      )
    case 2:
      return (
        '<h2>Wind the mainspring</h2><p>The crown turns the ratchet and barrel arbor. The click keeps the ratchet from slipping back.</p><div class="rule">' +
        label('Illustrative reserve') +
        '<div class="big">' +
        datum('reserve') +
        '</div><div class="meter"><i></i></div>' +
        rows([
          ['Releases left', datum('units')],
          ['Mechanism', datum('status')],
        ]) +
        '<p class="note">One wind adds up to 10% of the model budget. Spring flex is illustrative.</p></div><div class="rule"><h3>Try the last five ticks</h3><p class="small">Once locked, play the last five releases. Then wind and restart.</p><div class="actions">' +
        action('empty', 'Set five releases') +
        action('restart', 'Restart', 'RefreshCw') +
        '</div></div>'
      )
    case 3:
      return (
        '<h2>From barrel to escape</h2><p>Each wheel drives the next pinion. Together they turn a slow release of energy into much faster steps.</p><div class="rule">' +
        label('Dial side · Mean time per turn') +
        '<div class="ratios">' +
        train
          .map(
            ([id, n, p, period], i) =>
              '<button data-part="' +
              id +
              '"><b>' +
              (i % 2 ? '↻' : '↺') +
              '</b><span>' +
              components[id][0] +
              '</span><em>' +
              period +
              '</em>' +
              icon('ChevronRight') +
              '</button>'
          )
          .join('') +
        '</div><p class="note">Synthetic gearing · Arrows show rotation from the dial side. Playback speed leaves all ratios intact.</p></div><div class="actions">' +
        action('motion', 'Show motion works', 'Layers') +
        '</div>'
      )
    case 4:
      return (
        '<div class="phase-header">' +
        label('Release ' + datum('n')) +
        '<strong>' +
        datum('active') +
        '</strong></div><h2>' +
        datum('phase') +
        '</h2><div class="phases">' +
        PHASE.map((p, i) => '<i title="' + p + '"></i>').join('') +
        '</div><p class="explanation">' +
        datum('reason') +
        '</p><div class="inset">' +
        rollerInset +
        '<div><b>Roller &amp; impulse jewel</b><p>The ruby on the roller links the balance to the fork.</p></div></div><div class="actions">' +
        action('hold', 'Hold balance', 'Hand') +
        action('restart', 'Restart', 'RefreshCw') +
        '</div><p class="note" data-value="instruction"></p><div class="rule prediction">' +
        label('Make a prediction') +
        '<p>What happens to the train if the balance stops?</p><div class="actions"><button class="secondary" data-guess="0">It runs freely</button><button class="secondary" data-guess="1">It stays locked</button></div><p class="note" id="answer" role="status"></p></div>'
      )
    case 5:
      return (
        '<h2>Count the releases</h2><p>The escapement lets the train move in steps. Gearing turns those steps into three different readings.</p>' +
        rows([
          ['Completed releases', datum('n')],
          ['Elapsed model time', datum('elapsed')],
          ['Indicated time', datum('clock')],
        ]) +
        '<div class="rule">' +
        label('One turn of each hand') +
        rows([
          ['Small seconds', '300 releases'],
          ['Minutes', '18,000 releases'],
          ['Hours', '216,000 releases'],
        ]) +
        '<p class="note">Elapsed time includes the free swing. The hands advance only when the train moves.</p></div><div class="actions">' +
        action('face', 'Show movement', 'Layers') +
        action('reset', 'Reset', 'RotateCcw') +
        '</div>'
      )
  }
}
export function dataPanel() {
  return (
    '<h2>Movement data</h2>' +
    label('Live model') +
    rows([
      ['Indicated time', datum('clock')],
      ['Model time', datum('elapsed')],
      ['Completed releases', datum('n')],
      ['Remaining budget', datum('units')],
      ['Transport', datum('transport')],
      ['Mechanism', datum('status')],
      ['Stage', datum('phase')],
      ['Pallet', datum('active')],
    ]) +
    '<div class="rule">' +
    label('ETA 6497-1 · Nominal values') +
    rows([
      ['Frequency', '2.5 Hz'],
      ['Beats per hour', '18,000'],
      ['Reserve', '46 h min · 52 h typical'],
    ]) +
    '<p class="note">Reported specifications from ETA CT 6497-1, revision 13, p. 1. The release budget is synthetic.</p></div>'
  )
}
export const evidence =
  '<h2 id="dialog-title">Evidence &amp; scope</h2><p>This educational reconstruction follows the ETA 6497-1 architecture. It illustrates how a movement works. ETA has not certified this model.</p>' +
  '<h3>Reported specifications</h3><p><a href="https://portal.eta.ch/fr/technicaldocuments/index/pdf/id/1631/" target="_blank" rel="noopener">ETA technical communication</a> · CT 6497-1 FDE 482160 13, 15 April 2025, pp. 1 and 3. The supplied research pack cites a hand-wound movement with small seconds, 17 jewels and a 36.6 × 4.5 mm envelope.</p>' +
  '<h3>How the mechanism works</h3><p><a href="https://www.hautehorlogerie.org/en/watches-and-culture/library/how-does-a-mechanical-watch-work" target="_blank" rel="noopener">Fondation Haute Horlogerie</a> covers energy storage, transmission and display. <a href="https://horopedia.org/distribution-mechanism-swiss-lever-escapement/" target="_blank" rel="noopener">Horopedia</a> describes the Swiss lever sequence in section 6. These source notes come from the supplied research dated 12 December 2026.</p>' +
  '<h3>What the model assumes</h3><p>18,000 beats per hour gives five releases per second and 2.5 complete oscillations per second. We start halfway through a budget of 52 × 18,000 releases. This illustrates reserve without predicting a watch’s endurance.</p><p>The Mechanical Model Contract v0.1 supplies the synthetic tooth counts, equal half-tooth steps and phase durations. Shaft positions, contact gaps, spring shapes, materials and separated layers are illustrative. The timing is prescribed. Recoil, friction and torque curves are omitted.</p><p>Original geometry and diagrams. Fonts under the SIL Open Font License. Interface icons from Lucide under ISC and MIT licenses.</p>'
export function fallback(ch) {
  return (
    '<h2>How the movement works</h2>' +
    diagram('alt') +
    '<p>The mainspring turns the barrel. Gears carry motion to the escape wheel. The balance and hairspring set the rhythm, and alternating pallets let the train move in steps. The fourth wheel shows seconds. The cannon pinion and hour wheel carry minutes and hours.</p>' +
    (ch === 4
      ? '<ol>' +
        PHASE.map((name, i) => '<li><b>' + name + '</b> · ' + phaseText[i] + '</li>').join('') +
        '</ol>'
      : '')
  )
}
