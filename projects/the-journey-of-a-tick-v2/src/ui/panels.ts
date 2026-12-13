import type { Actions } from '../app/app';
import { COMPONENT, COMPONENTS, REGIONS, type ComponentId, type RegionId } from '../content/components';
import { KIND_LABEL, SPECS } from '../content/evidence';
import { DEG_PER_RELEASE, TEETH, type ArborId } from '../core/constants';
import { formatClock, handAngles } from '../core/kinematics';
import { h, setAttr, setText, toggleAttr } from './dom';
import { cap, directionOf, duration, int, period, reserveText, statusText } from './format';
import type { View } from './overview';

/** Every component, as text. The same stable IDs are used by the 3D view. */
export function componentsView(act: Actions, isVisible: (id: ComponentId) => boolean): View {
  const items = new Map<ComponentId, HTMLButtonElement>();
  const groups: HTMLElement[] = [];
  for (const r of Object.keys(REGIONS) as RegionId[]) {
    const list = h('ul', {});
    for (const c of COMPONENTS.filter((x) => x.region === r)) {
      const b = h('button', { type: 'button', class: 'component', 'aria-pressed': 'false', 'data-testid': `component-${c.id}`, onclick: () => act.select(c.id) }, h('span', { text: c.name }), h('span', { class: 'component-state' }));
      items.set(c.id, b);
      list.append(h('li', {}, b));
    }
    groups.push(h('section', { 'data-region': r }, h('h3', { class: 'eyebrow-quiet', text: REGIONS[r].name }), list));
  }
  const name = h('h2', { 'data-testid': 'detail-name' });
  const summary = h('p', { class: 'detail-summary' });
  const detail = h('p', {});
  const model = h('p', { class: 'note' });
  const meta = h('p', { class: 'detail-meta' });
  const clear = h('button', { type: 'button', class: 'btn', onclick: () => act.select(null), 'data-testid': 'clear-selection' }, h('span', { class: 'btn-label', text: 'Clear selection' }));
  const card = h('div', { class: 'detail', 'aria-live': 'polite' }, meta, name, summary, detail, model, h('div', { class: 'actions' }, clear));
  const empty = h('div', { class: 'panel-head' }, h('h2', { text: 'Parts of the watch' }), h('p', { text: 'Choose a part here or click it in the view.' }));
  const el = h('div', { class: 'view' }, empty, card, ...groups);
  let shown: ComponentId | null | undefined;
  return {
    el,
    update(_s, p) {
      for (const [id, b] of items) {
        setAttr(b, 'aria-pressed', String(id === p.selected));
        const vis = isVisible(id);
        setText(b.lastElementChild!, vis ? '' : 'Not in this view');
        toggleAttr(b, 'data-away', !vis);
      }
      const id = p.selected;
      card.hidden = !id;
      empty.hidden = !!id;
      if (id === shown) {
        if (id) setText(meta, `${REGIONS[COMPONENT.get(id)!.region].name}${isVisible(id) ? '' : ' · not shown in this view'}`);
        return;
      }
      shown = id;
      if (!id) return;
      const c = COMPONENT.get(id)!;
      setText(meta, `${REGIONS[c.region].name}${isVisible(id) ? '' : ' · not shown in this view'}`);
      setText(name, c.name);
      setText(summary, c.summary);
      setText(detail, c.detail);
      const bits = [c.model, c.part ? `Position ${c.part} in the ETA parts list.` : null].filter(Boolean);
      setText(model, bits.join(' '));
      model.hidden = bits.length === 0;
    },
  };
}

const wrap = (d: number) => ((d % 360) + 360) % 360;

export function dataView(act: Actions, rate: HTMLElement | null): View {
  const live = {
    time: h('dd', {}),
    status: h('dd', {}),
    releases: h('dd', {}),
    run: h('dd', {}),
    reserve: h('dd', {}),
    lock: h('dd', {}),
  };
  const hands = { hour: h('td', {}), minute: h('td', {}), second: h('td', {}) };
  const row = (k: string, v: HTMLElement) => h('div', {}, h('dt', { text: k }), v);
  const arbors: [string, ArborId, string][] = [
    ['Barrel', 'barrel', `${TEETH.barrel}`],
    ['Centre', 'centre', `${TEETH.centre} / ${TEETH.centrePinion}`],
    ['Third', 'third', `${TEETH.third} / ${TEETH.thirdPinion}`],
    ['Fourth', 'fourth', `${TEETH.fourth} / ${TEETH.fourthPinion}`],
    ['Escape', 'escape', `${TEETH.escape} / ${TEETH.escapePinion}`],
    ['Hour wheel', 'hourWheel', `${TEETH.hourWheel}`],
  ];
  const el = h(
    'div',
    { class: 'view' },
    h('div', { class: 'panel-head' }, h('h2', { text: 'The model right now' }), h('p', { text: 'Every view reads these values from one shared state.' })),
    h('dl', { class: 'data-list' }, row('Dial shows', live.time), row('State', live.status), row('Releases', live.releases), row('Running time', live.run), row('Reserve (illustrative)', live.reserve), row('Tooth held by', live.lock)),
    h('table', { class: 'data-table' }, h('caption', { text: 'Hand angles, clockwise from 12' }), h('tbody', {}, h('tr', {}, h('th', { scope: 'row', text: 'Hour' }), hands.hour), h('tr', {}, h('th', { scope: 'row', text: 'Minute' }), hands.minute), h('tr', {}, h('th', { scope: 'row', text: 'Second' }), hands.second))),
    h(
      'table',
      { class: 'data-table' },
      h('caption', { text: 'Gear train: model parameters, not ETA data' }),
      h('thead', {}, h('tr', {}, ...['Arbor', 'Teeth', 'One turn', 'Degrees per release'].map((t) => h('th', { scope: 'col', text: t })))),
      h('tbody', {}, ...arbors.map(([n, id, teeth]) => h('tr', {}, h('th', { scope: 'row', text: n }), h('td', { text: teeth }), h('td', { text: period(id) }), h('td', { text: `${directionOf(id) === 'clockwise' ? '+' : '−'}${+Math.abs(DEG_PER_RELEASE[id]).toPrecision(3)}°` })))),
    ),
    h('p', { class: 'note', text: 'Wheel teeth / pinion leaves. Plus is clockwise seen from the dial.' }),
    h(
      'table',
      { class: 'data-table specs' },
      h('caption', { text: 'The real ETA 6497-1, as documented' }),
      h('tbody', {}, ...SPECS.map((x) => h('tr', {}, h('th', { scope: 'row', text: x.label }), h('td', {}, h('span', { text: x.value }), h('small', { text: `${KIND_LABEL[x.kind]}, ${x.ref}` }))))),
    ),
    rate,
    h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn', onclick: () => act.dialog('evidence') }, h('span', { class: 'btn-label', text: 'Sources and limits' }))),
  );
  return {
    el,
    update(st) {
      setText(live.time, formatClock(st.indicatedSeconds));
      setText(live.status, statusText(st));
      setText(live.releases, int(st.releases));
      setText(live.run, duration(st.runTime));
      setText(live.reserve, reserveText(st));
      const fast = st.transport === 'playing' && st.speed === 1 && st.status === 'running';
      setText(live.lock, fast ? 'Entry and exit in turn' : st.lockedOn ? `${cap(st.lockedOn)} pallet` : 'None, tooth passing');
      const a = handAngles(st.q);
      setText(hands.hour, `${wrap(a.hour).toFixed(2)}°`);
      setText(hands.minute, `${wrap(a.minute).toFixed(2)}°`);
      setText(hands.second, `${wrap(a.second).toFixed(1)}°`);
    },
  };
}
