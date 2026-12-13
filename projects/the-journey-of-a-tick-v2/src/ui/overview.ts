import type { Presentation, Region } from '../app/state';
import type { Actions } from '../app/app';
import { CHAIN, CHAPTERS, PHASE_TEXT, PREDICTION, QUIZ, TRAIN_STEPS } from '../content/chapters';
import { REGIONS } from '../content/components';
import { NEAR_DEPLETION_UNITS, PHASES } from '../core/constants';
import { formatClock } from '../core/kinematics';
import type { Snapshot } from '../core/mechanism';
import type { ChapterId } from '../scene/presets';
import { chainIcon } from './diagrams';
import { h, icon, setAttr, setText, toggleAttr } from './dom';
import { cap, directionOf, duration, int, period, phaseView, reserveText, statusText } from './format';

/** A piece of interface: built once, then kept in step with the model and the presentation. */
export interface View {
  el: HTMLElement;
  update(s: Snapshot, p: Presentation): void;
}

const button = (label: string, onclick: () => void, opts: { kind?: string; icon?: string; id?: string } = {}): HTMLButtonElement =>
  h('button', { type: 'button', class: `btn ${opts.kind ?? ''}`, onclick, 'data-testid': opts.id }, opts.icon ? icon(opts.icon, 18) : null, h('span', { class: 'btn-label', text: label }));

const setLabel = (b: HTMLButtonElement, text: string) => setText(b.querySelector('.btn-label')!, text);

const head = (c: ChapterId, lead?: string) => {
  const t = CHAPTERS[c - 1]!;
  return h('div', { class: 'panel-head' }, h('h2', { text: t.heading }), h('p', { text: lead ?? t.lead }));
};

const nextLink = (c: ChapterId, act: Actions) => {
  const n = CHAPTERS[c];
  if (!n) return null;
  return h('button', { type: 'button', class: 'next-link', onclick: () => act.chapter(n.id), 'data-testid': 'next-chapter' }, h('span', { class: 'next-kicker', text: 'Next' }), h('span', { text: n.title }), icon('arrow', 20));
};

const note = (text: string) => h('p', { class: 'note' }, text);

function chain(onPick?: (id: string) => void): HTMLElement {
  const list = h('ol', { class: 'chain', 'aria-label': 'From stored energy to displayed time' });
  CHAIN.forEach((c, i) => {
    const body = [chainIcon(c.id), h('span', { class: 'chain-text' }, h('span', { text: c.verb }), h('span', { text: c.noun }))];
    list.append(
      h(
        'li',
        { 'data-tone': c.tone },
        onPick ? h('button', { type: 'button', class: 'chain-item', onclick: () => onPick(c.id) }, ...body) : h('div', { class: 'chain-item' }, ...body),
        i < CHAIN.length - 1 ? h('span', { class: 'chain-arrow', 'aria-hidden': 'true' }, icon('arrow', 18)) : null,
      ),
    );
  });
  return list;
}

// ---- 1 -------------------------------------------------------------------------

function mystery(act: Actions): View {
  const goals = ['See how energy is stored and replenished.', 'Follow the motion through the gear train.', 'Discover how the escapement and balance regulate time.'];
  const el = h(
    'div',
    { class: 'view' },
    head(1),
    chain((id) => act.chapter(({ store: 3, transmit: 4, control: 5, keep: 5 } as Record<string, ChapterId>)[id]!)),
    h('hr'),
    h('h3', { class: 'eyebrow-quiet', text: 'In this experience you will' }),
    h('ul', { class: 'checks' }, ...goals.map((g) => h('li', {}, icon('check', 26), h('span', { text: g })))),
    nextLink(1, act),
  );
  return { el, update() {} };
}

// ---- 2 -------------------------------------------------------------------------

function beneath(act: Actions): View {
  const order: Region[] = ['energy', 'transmission', 'regulation', 'display'];
  const cards = new Map<Region, HTMLButtonElement>();
  for (const id of order) {
    const r = REGIONS[id];
    cards.set(
      id,
      h(
        'button',
        { type: 'button', class: 'region', 'aria-pressed': 'false', 'data-region': id, 'data-testid': `region-${id}`, onclick: () => act.region(id) },
        h('span', { class: 'region-name' }, h('b', { text: r.name }), h('span', { class: 'region-verb', text: r.verb })),
        h('span', { class: 'region-blurb', text: r.blurb }),
      ),
    );
  }
  const whole = button('Show the whole movement', () => act.region(null), { id: 'region-none' });
  const layers = button('Separate the layers', () => act.toggleSeparated(), { icon: 'layers', id: 'separate' });
  const top = head(2);
  const lead = top.querySelector('p')!;
  const el = h('div', { class: 'view' }, top, h('div', { class: 'regions', role: 'group', 'aria-label': 'Systems of the watch' }, ...cards.values()), h('div', { class: 'actions' }, layers, whole), nextLink(2, act));
  return {
    el,
    update(_s, p) {
      for (const [id, b] of cards) setAttr(b, 'aria-pressed', String(p.region === id));
      setText(
        lead,
        p.flat
          ? 'This is a plan of the movement seen from the dial, with the crown on the right. Pick a system to see which parts belong to it.'
          : p.region === 'display'
            ? 'This is the dial side with the dial taken off, so the crown would be on the right again. Pick a system to see which parts belong to it.'
            : CHAPTERS[1]!.lead,
      );
      layers.hidden = p.flat;
      setLabel(layers, p.separated ? 'Put the layers back' : 'Separate the layers');
      toggleAttr(whole, 'disabled', p.region === null);
    },
  };
}

// ---- 3 -------------------------------------------------------------------------

function energy(act: Actions): View {
  const fill = h('div', { class: 'gauge-fill' });
  const gaugeText = h('strong', {});
  const gauge = h('div', { class: 'gauge', role: 'img', 'aria-label': 'Illustrative reserve' }, fill, ...[25, 50, 75].map((x) => h('i', { style: `left:${x}%` })));
  const wind = button('Wind the crown', () => act.wind(), { kind: 'btn-primary', icon: 'cw', id: 'wind' });
  const low = button('Leave five releases', () => act.nearDepletion(), { id: 'near-depletion' });
  const restart = button('Restart the watch', () => act.restart(), { kind: 'btn-primary', icon: 'play', id: 'restart-energy' });
  const state = h('p', { class: 'state-line', 'data-testid': 'energy-state' });
  const pips = h('div', { class: 'pips', 'aria-hidden': 'true' }, ...Array.from({ length: NEAR_DEPLETION_UNITS }, () => h('i')));
  const why = h('p', { class: 'hint' });
  const el = h(
    'div',
    { class: 'view' },
    head(3),
    h('div', { class: 'gauge-block' }, h('div', { class: 'gauge-head' }, h('span', { text: 'Reserve' }), gaugeText), gauge, pips),
    state,
    h('div', { class: 'actions' }, wind, restart, low),
    why,
    h(
      'ul',
      { class: 'facts' },
      h('li', {}, h('b', { text: 'Winding' }), ' turns the arbor in the middle. Coils gather around it.'),
      h('li', {}, h('b', { text: 'Running' }), ' turns the drum. Coils move out to its wall.'),
      h('li', {}, h('b', { text: 'The click' }), ' drops into the ratchet wheel so the arbor cannot turn back.'),
    ),
    note('The reserve counter is a model: it counts releases, not joules. ETA documents 46 h minimum and 52 h typical for the real movement.'),
    nextLink(3, act),
  );
  return {
    el,
    update(st, p) {
      fill.style.transform = `scaleX(${Math.max(st.reserveRatio, st.reserve > 0 ? 0.004 : 0)})`;
      setText(gaugeText, reserveText(st));
      toggleAttr(wind, 'disabled', !st.canWind);
      const dead = st.status === 'depleted' || st.status === 'stopped';
      restart.hidden = !(dead && st.canRestart);
      wind.classList.toggle('btn-primary', restart.hidden);
      toggleAttr(low, 'disabled', st.pendingNearDepletion || st.status === 'depleted');
      const last = st.reserve <= NEAR_DEPLETION_UNITS;
      pips.hidden = !last;
      if (last) [...pips.children].forEach((x, i) => toggleAttr(x, 'data-on', i < st.reserve));
      setText(
        state,
        st.status === 'depleted' && !st.canRestart
          ? 'The spring has no releases left. The train is locked and the hands have stopped.'
          : st.status === 'depleted'
            ? 'There is energy in the spring again. Restart the watch to let it run.'
            : st.pendingNearDepletion
              ? 'Waiting for the next safe lock…'
              : last
                ? `${st.reserve} ${st.reserve === 1 ? 'release' : 'releases'} left, then the watch stops.`
                : statusText(st) === 'Running'
                  ? 'Running. Each release uses one unit of the reserve.'
                  : statusText(st),
      );
      setText(
        why,
        st.reserve > 0 && !st.canWind ? (st.reserveRatio >= 1 ? 'The spring is fully wound.' : 'Winding is available once the step reaches a safe lock.') : p.flat ? 'Winding never moves the hands.' : 'Winding never moves the hands. You can also drag the crown in the view.',
      );
    },
  };
}

// ---- 4 -------------------------------------------------------------------------

function transmission(act: Actions): View {
  const rows = TRAIN_STEPS.map((t, i) => {
    const dir = directionOf(t.arbor);
    const b = h(
      'button',
      { type: 'button', class: 'train-row', 'aria-pressed': 'false', onclick: () => act.trainStep(i), 'data-testid': `train-${t.arbor}` },
      h('span', { class: 'train-name', text: t.title }),
      h('span', { class: 'train-dir' }, icon(dir === 'clockwise' ? 'cw' : 'ccw', 17), h('span', { class: 'train-dir-text', text: dir === 'clockwise' ? 'Clockwise' : 'Anticlockwise' })),
      h('span', { class: 'train-period', text: period(t.arbor) }),
    );
    return h('li', {}, b);
  });
  const title = h('h3', {});
  const text = h('p', {});
  const mesh = h('p', { class: 'mesh' });
  const follow = button('Follow the train', () => act.trainStep('next'), { kind: 'btn-primary', icon: 'arrow', id: 'follow-train' });
  const el = h(
    'div',
    { class: 'view' },
    head(4),
    h('div', { class: 'actions' }, follow),
    h('div', { class: 'train-head', 'aria-hidden': 'true' }, h('span', { text: 'Wheel' }), h('span', { text: 'From the dial' }), h('span', { text: 'One turn' })),
    h('ol', { class: 'train' }, ...rows),
    h('div', { class: 'callout', 'data-testid': 'train-text' }, title, text, mesh),
    note('Model values. Tooth counts are a reconstruction, not verified ETA data. One turn is the average time at 18,000 beats per hour.'),
    nextLink(4, act),
  );
  return {
    el,
    update(_s, p) {
      const i = TRAIN_STEPS.findIndex((t) => t.id === p.selected);
      rows.forEach((r, k) => setAttr(r.firstElementChild!, 'aria-pressed', String(k === i)));
      const t = TRAIN_STEPS[i];
      setText(title, t ? t.title : 'From slow and strong to quick and light');
      setText(text, t ? t.text : 'The barrel takes 8 hours for one turn. The escape wheel takes 6 seconds.');
      setText(mesh, t?.mesh ?? '');
      mesh.hidden = !t?.mesh;
      setLabel(follow, i < 0 ? 'Follow the train' : i === TRAIN_STEPS.length - 1 ? 'Start again at the barrel' : `Next: ${TRAIN_STEPS[i + 1]!.title.toLowerCase()}`);
    },
  };
}

// ---- 5 -------------------------------------------------------------------------

function tick(act: Actions): View {
  const slow = button('Slow motion', () => act.speed(0.1), { icon: 'minus', id: 'slow' });
  const step = button('Step', () => act.step(), { kind: 'btn-primary', icon: 'step', id: 'step' });
  const hold = button('Hold the balance', () => act.hold(), { icon: 'hand', id: 'hold' });
  const restart = button('Restart the balance', () => act.restart(), { kind: 'btn-primary', icon: 'play', id: 'restart' });
  const title = h('h3', { 'data-testid': 'phase-title' });
  const text = h('p', { 'data-testid': 'phase-text' });
  const follow = h('p', { class: 'mesh' });
  const locked = h('dd', { 'data-testid': 'locked' });
  const releases = h('dd', { 'data-testid': 'releases' });
  const turn = h('dd', { 'data-testid': 'next-release' });

  const options = PREDICTION.options.map((o) =>
    h('button', { type: 'button', class: 'option', 'aria-pressed': 'false', onclick: () => act.predict(o.id), 'data-testid': `predict-${o.id}` }, h('span', { class: 'option-mark', 'aria-hidden': 'true' }), h('span', { text: o.label }), h('span', { class: 'option-tag' })),
  );
  const revealText = h('p', {});
  const tryIt = button('Try it: hold the balance', () => act.hold(), { icon: 'hand', id: 'try-hold' });
  const reveal = h('div', { class: 'callout', role: 'status', 'data-testid': 'prediction-result' }, revealText, h('div', { class: 'actions' }, tryIt));

  const sequence = h('ol', { class: 'sequence' }, ...PHASE_TEXT.map((p) => h('li', {}, h('b', { text: p.name }), ` ${p.text('active', 'opposite')}`)));

  const el = h(
    'div',
    { class: 'view' },
    head(5),
    h('div', { class: 'actions', role: 'group', 'aria-label': 'Escapement controls' }, step, hold, restart, slow),
    h('div', { class: 'callout phase-card' }, title, text, follow),
    h('dl', { class: 'trio' }, h('div', {}, h('dt', { text: 'Holding the wheel' }), locked), h('div', {}, h('dt', { text: 'Next to release' }), turn), h('div', {}, h('dt', { text: 'Releases' }), releases)),
    h('section', { class: 'predict' }, h('h3', { class: 'eyebrow-quiet', text: 'Predict' }), h('p', { class: 'question', text: PREDICTION.question }), h('div', { class: 'options', role: 'group', 'aria-label': PREDICTION.question }, ...options), reveal),
    h('details', {}, h('summary', { text: 'All five steps as text' }), sequence, h('p', { class: 'note', text: 'Then the next beat starts on the other pallet. Two beats make one full swing of the balance.' })),
    note('The balance keeps its own steady rate here because the model prescribes it. It is not calculated from forces.'),
    nextLink(5, act),
  );

  return {
    el,
    update(st, p) {
      const v = phaseView(st);
      const info = PHASE_TEXT.find((x) => x.id === v.id)!;
      const next = PHASE_TEXT.find((x) => x.id === v.next)!;
      const halted = st.status === 'stopped' || st.status === 'depleted';
      const fast = st.transport === 'playing' && st.speed === 1 && !halted;
      const pending = st.status === 'stop-requested';

      setText(title, halted ? (st.status === 'depleted' ? 'Run down' : 'Balance held') : fast ? 'Too quick to see' : v.done ? `${info.name}: done` : info.name);
      setText(
        text,
        halted
          ? `The ${st.lockedOn} pallet is holding a tooth. The spring still pushes, but the wheel cannot move until the balance returns.`
          : fast
            ? 'A whole beat takes 0.2 seconds, and the release itself only a small part of that. Slow it down, or step through it.'
            : info.text(v.pallet, v.other),
      );
      setText(follow, v.done && !halted ? `Next: ${next.name.toLowerCase()}. ${next.short}.` : pending ? 'The balance will be held at the next safe lock.' : '');
      follow.hidden = !follow.textContent;

      toggleAttr(step, 'disabled', !st.canStep);
      setLabel(step, st.transport === 'inspection' && st.canStep ? `Step: ${next.name.toLowerCase()}` : st.transport === 'paused' ? `Finish: ${info.name.toLowerCase()}` : 'Pause and step');
      hold.hidden = halted;
      toggleAttr(hold, 'disabled', pending);
      setLabel(hold, pending ? 'Stopping…' : 'Hold the balance');
      restart.hidden = !(halted && st.canRestart);
      toggleAttr(slow, 'aria-pressed', false);
      slow.hidden = st.speed === 0.1 && st.transport === 'playing';

      setText(locked, fast ? 'Alternating' : st.lockedOn ? `${cap(st.lockedOn)} pallet` : 'None (passing)');
      setText(turn, fast ? 'Alternating' : `${cap(st.nextPallet)} pallet`);
      setText(releases, int(st.releases));

      const chosen = p.prediction;
      options.forEach((b, i) => {
        const o = PREDICTION.options[i]!;
        setAttr(b, 'aria-pressed', String(chosen === o.id));
        const right = chosen !== null && o.id === PREDICTION.answer;
        toggleAttr(b, 'data-right', right);
        setText(b.querySelector('.option-tag')!, right ? 'Correct' : chosen === o.id ? 'Your guess' : '');
      });
      reveal.hidden = chosen === null;
      setText(revealText, chosen === null ? '' : `${chosen === PREDICTION.answer ? 'Yes. ' : 'Not quite. '}${PREDICTION.reveal}`);
      toggleAttr(tryIt, 'disabled', st.status !== 'running');
      setLabel(tryIt, st.status === 'stopped' ? 'The balance is held now' : 'Try it: hold the balance');
    },
  };
}

// ---- 6 -------------------------------------------------------------------------

function becomesTime(act: Actions): View {
  const releases = h('dd', { 'data-testid': 'releases' });
  const elapsed = h('dd', { 'data-testid': 'elapsed' });
  const indicated = h('dd', { 'data-testid': 'indicated' });
  const see = button('See what drives the hands', () => act.seeThrough(), { kind: 'btn-primary', icon: 'layers', id: 'see-through' });

  const quiz = h('div', { class: 'quiz' });
  const score = h('p', { class: 'state-line', role: 'status', 'data-testid': 'quiz-score' });
  const answers = new Map<string, number>();
  for (const q of QUIZ) {
    const feedback = h('p', { class: 'feedback', role: 'status' });
    const inputs = q.options.map((o, i) => {
      const input = h('input', { type: 'radio', name: `quiz-${q.id}`, value: i, 'data-testid': `quiz-${q.id}-${i}` });
      input.addEventListener('change', () => {
        answers.set(q.id, i);
        const ok = i === q.answer;
        feedback.textContent = `${ok ? 'Right.' : 'Not this one.'} ${ok ? q.why : 'Try another answer.'}`;
        toggleAttr(feedback, 'data-right', ok);
        const right = QUIZ.filter((x) => answers.get(x.id) === x.answer).length;
        score.textContent = right === QUIZ.length ? 'All four are right. You have followed a tick from spring to hand.' : `${right} of ${QUIZ.length} right so far.`;
      });
      return h('label', { class: 'radio' }, input, h('span', { text: o }));
    });
    quiz.append(h('fieldset', {}, h('legend', { text: q.question }), ...inputs, feedback));
  }

  const el = h(
    'div',
    { class: 'view' },
    head(6),
    h('dl', { class: 'counters' }, h('div', {}, h('dt', { text: 'Releases counted' }), releases), h('div', {}, h('dt', { text: 'Running time (÷ 5)' }), elapsed), h('div', {}, h('dt', { text: 'Time on the dial' }), indicated)),
    h(
      'table',
      { class: 'hands-table' },
      h('caption', { text: 'What one release moves' }),
      h('tbody', {}, ...[['Small seconds hand', '1.2°', '300 releases a turn'], ['Minute hand', '0.02°', '18,000 releases a turn'], ['Hour hand', '1/600°', '216,000 releases a turn']].map(([a, b, c]) => h('tr', {}, h('th', { scope: 'row', text: a }), h('td', { text: b }), h('td', { text: c })))),
    ),
    h('div', { class: 'actions' }, see),
    h('hr'),
    h('h3', { class: 'eyebrow-quiet', text: 'The whole journey' }),
    chain((id) => act.chapter(({ store: 3, transmit: 4, control: 5, keep: 5 } as Record<string, ChapterId>)[id]!)),
    h('p', { class: 'recap', text: 'The spring pushes. The train carries the push. The balance decides when each step happens, and gets a small push back in return. The hands show the count.' }),
    h('hr'),
    h('h3', { class: 'eyebrow-quiet', text: 'Check yourself' }),
    quiz,
    score,
    h('hr'),
    h('h3', { class: 'eyebrow-quiet', text: 'Go further' }),
    h('p', { text: 'Real oscillators are never perfect. See how a tiny, constant rate error adds up over days.' }),
    h('div', { class: 'actions' }, button('Try the rate experiment', () => act.rateExperiment(), { icon: 'bars', id: 'open-rate' })),
    h('hr'),
    h('div', { class: 'actions' }, button('Keep exploring', () => act.chapter(2), { icon: 'arrow' }), button('Start again', () => act.reset(), { icon: 'reset', id: 'start-again' })),
  );
  return {
    el,
    update(st, p) {
      setText(releases, int(st.releases));
      setText(elapsed, duration(st.releases / 5));
      setText(indicated, formatClock(st.indicatedSeconds));
      setLabel(see, p.seeThrough ? (p.flat ? 'Show the dial again' : 'Put the dial back') : 'See what drives the hands');
    },
  };
}

export function overviewFor(c: ChapterId, act: Actions): View {
  return [mystery, beneath, energy, transmission, tick, becomesTime][c - 1]!(act);
}

// ---- phase strip over the escapement ------------------------------------------------

export function phaseStrip(): View {
  // Segment widths are for reading; the true share of the beat is printed beneath each name.
  const weights = [1, 1.15, 1, 1.25, 1.6];
  const total = weights.reduce((a, b) => a + b, 0);
  const marker = h('div', { class: 'strip-marker', 'aria-hidden': 'true' });
  const cells = PHASES.map((p, i) => {
    const t = PHASE_TEXT.find((x) => x.id === p.id)!;
    return h('li', { style: `flex:${weights[i]}`, 'data-phase': p.id }, h('b', { text: t.name }), h('span', { text: `${Math.round((p.end - p.start) * 100)}% of the beat` }));
  });
  const side = h('span', { class: 'strip-side', 'data-testid': 'active-pallet' });
  const el = h('div', { class: 'strip', 'data-testid': 'phase-strip' }, h('div', { class: 'strip-head' }, h('span', { text: 'One beat' }), side), h('div', { class: 'strip-track' }, h('ol', {}, ...cells), marker));
  return {
    el,
    update(st) {
      const i = PHASES.findIndex((p) => p.id === st.phase);
      const before = weights.slice(0, i).reduce((a, b) => a + b, 0);
      marker.style.transform = `translateX(${((before + weights[i]! * st.phaseProgress) / total) * 100}%)`;
      const readable = !(st.transport === 'playing' && st.speed === 1 && (st.status === 'running' || st.status === 'stop-requested'));
      const v = phaseView(st);
      cells.forEach((c, k) => toggleAttr(c, 'data-current', readable && PHASES[k]!.id === v.id));
      const halted = st.status === 'stopped' || st.status === 'depleted';
      setText(side, halted ? `Locked on the ${st.lockedOn} pallet` : readable ? `Releasing: ${v.pallet} pallet` : 'Entry and exit pallets alternate');
    },
  };
}

