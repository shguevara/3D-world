import type { Actions } from '../app/app';
import { LAYER_GROUPS, type LayerGroupId, type Tab } from '../app/state';
import { CHAPTERS } from '../content/chapters';
import { SPEEDS, type Speed } from '../core/constants';
import type { ChapterId } from '../scene/presets';
import { h, icon, s } from './dom';

/** Static frame of the interface. Returns the handles the app keeps in step with the model. */
export function buildShell(act: Actions) {
  const tool = (id: 'evidence' | 'glossary' | 'settings', label: string, ic: string) =>
    h('button', { type: 'button', class: 'tool', 'aria-haspopup': 'dialog', onclick: () => act.dialog(id), 'data-testid': `open-${id}` }, icon(ic, 24), h('span', { text: label }));

  const header = h(
    'header',
    { class: 'top' },
    h('div', { class: 'brand' }, s('svg', { viewBox: '0 0 40 30', width: 40, height: 30, 'aria-hidden': 'true', class: 'mark' }, s('path', { d: 'M3 28L14 2M15 28L26 2M27 28L38 2' })), h('h1', { text: 'The Journey of a Tick' })),
    h('p', { class: 'brand-q', text: 'How does a spring keep time?' }),
    h('div', { class: 'tools' }, tool('evidence', 'Evidence', 'info'), tool('glossary', 'Glossary', 'book'), tool('settings', 'Settings', 'gear')),
  );

  const chapterButtons = CHAPTERS.map((c) =>
    h(
      'button',
      { type: 'button', class: 'chapter', onclick: () => act.chapter(c.id), 'data-testid': `chapter-${c.id}`, 'aria-label': `Chapter ${c.id}: ${c.title}` },
      h('span', { class: 'chapter-n', text: String(c.id).padStart(2, '0') }),
      h('span', { class: 'chapter-t' }, h('span', { text: c.nav[0] }), h('span', { text: c.nav[1] })),
    ),
  );
  const nav = h('nav', { class: 'chapters', 'aria-label': 'Chapters' }, h('ol', {}, ...chapterButtons.map((b) => h('li', {}, b))));

  // ---- scene ----------------------------------------------------------------------
  const canvasHost = h('div', { class: 'canvas-host' });
  const diagramHost = h('div', { class: 'diagram-host', hidden: true });
  const heroAction = h('button', { type: 'button', class: 'btn btn-hero', onclick: () => act.heroAction(), 'data-testid': 'hero-action' }, icon('play', 24), h('span', { class: 'btn-label', text: 'Reveal the movement' }));
  const heroText = h(
    'div',
    { class: 'hero-text' },
    h('p', { class: 'eyebrow', text: 'Mechanical intelligence' }),
    h('p', { class: 'display', 'aria-hidden': 'true' }, h('span', { text: 'The Journey' }), h('span', { text: 'of a Tick' })),
    h('p', { class: 'display-q', 'aria-hidden': 'true', text: 'How does a spring keep time?' }),
    h('p', { class: 'hero-p', text: 'Explore the miniature machine inside a mechanical watch and discover how stored energy becomes precise time.' }),
  );
  const local = h('span', { class: 'scope-local', 'data-testid': 'disclosure-local' });
  const scope = h(
    'div',
    { class: 'scope' },
    h('span', { class: 'scope-main', 'data-testid': 'disclosure' }, 'Educational reconstruction based on ETA 6497-1.', h('button', { type: 'button', class: 'info', 'aria-label': 'What this reconstruction is based on', onclick: () => act.dialog('evidence') }, icon('info', 24))),
    local,
  );
  const hero = h('div', { class: 'hero' }, heroText, heroAction, scope);
  const sceneNo = h('span', { class: 'scene-no' });
  const sceneQ = h('span', { class: 'scene-q' });
  const sceneTitle = h('p', { class: 'scene-title' }, sceneNo, sceneQ);
  const back = h('button', { type: 'button', class: 'btn btn-small', hidden: true, onclick: () => act.camera('reset'), 'data-testid': 'return-view' }, icon('reset', 16), h('span', { class: 'btn-label', text: 'Return to view' }));
  const corner = h('div', { class: 'corner' });
  const dock = h('div', { class: 'dock' });
  const insetFrame = h('figure', { class: 'inset', hidden: true }, h('figcaption', {}, h('b', { text: 'Linked view' }), h('span', { text: 'The balance’s jewel in the fork' })));
  const notice = h('div', { class: 'notice', hidden: true });
  const loading = h('div', { class: 'loading' }, h('div', { class: 'loading-ring', 'aria-hidden': 'true' }), h('p', { role: 'status', text: 'Setting up the watch…' }));
  const scene = h('section', { class: 'scene', 'aria-label': 'Interactive watch' }, canvasHost, diagramHost, sceneTitle, corner, insetFrame, hero, dock, notice, loading);

  // ---- panel ------------------------------------------------------------------------
  const tabs = (['overview', 'components', 'data'] as Tab[]).map((id) =>
    h(
      'button',
      { type: 'button', role: 'tab', id: `tab-${id}`, 'aria-controls': 'panel-body', class: 'tab', onclick: () => act.tab(id), 'data-testid': `tab-${id}` },
      icon({ overview: 'book', components: 'layers', data: 'bars' }[id], 24),
      h('span', { text: { overview: 'Overview', components: 'Components', data: 'Data' }[id] }),
    ),
  );
  const tablist = h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Reading panel' }, ...tabs);
  tablist.addEventListener('keydown', (e) => {
    const i = tabs.indexOf(document.activeElement as HTMLButtonElement);
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (i < 0 || !d) return;
    e.preventDefault();
    const n = tabs[(i + d + tabs.length) % tabs.length]!;
    n.focus();
    n.click();
  });
  const body = h('div', { class: 'panel-body', id: 'panel-body', role: 'tabpanel', tabindex: 0 });
  const panel = h('aside', { class: 'panel', id: 'panel', 'aria-label': 'Reading panel' }, tablist, body);

  // ---- transport --------------------------------------------------------------------
  const time = h('span', { class: 'clock', 'data-testid': 'indicated-time' });
  const reserve = h('span', { class: 'reserve-text', 'data-testid': 'reserve' });
  const reserveFill = h('span', { class: 'reserve-fill' });
  const prev = h('button', { type: 'button', class: 'round', 'aria-label': 'Previous chapter', title: 'Previous chapter', onclick: () => act.chapterBy(-1), 'data-testid': 'prev' }, icon('prev', 26));
  const next = h('button', { type: 'button', class: 'round', 'aria-label': 'Next chapter', title: 'Next chapter', onclick: () => act.chapterBy(1), 'data-testid': 'next' }, icon('next', 26));
  const play = h('button', { type: 'button', class: 'round round-main', onclick: () => act.togglePlay(), 'data-testid': 'play' });
  const status = h('p', { class: 'status', 'data-testid': 'status' });
  const speeds = SPEEDS.map((v) =>
    h('button', { type: 'button', class: 'seg', onclick: () => act.speed(v), 'data-testid': `speed-${v}`, 'aria-label': `Speed ${v} times` }, `${v}×`),
  );

  const layersMenu = h('div', { class: 'menu', id: 'menu-layers', popover: 'auto', role: 'group', 'aria-label': 'Layers' });
  const cam = (label: string, ic: string, kind: Parameters<Actions['camera']>[0]) => h('button', { type: 'button', class: 'cam', 'aria-label': label, title: label, onclick: () => act.camera(kind), 'data-testid': `cam-${kind}` }, icon(ic, 20));
  const rotateMenu = h(
    'div',
    { class: 'menu', id: 'menu-rotate', popover: 'auto', role: 'group', 'aria-label': 'Rotate' },
    h('div', { class: 'pad' }, cam('Turn up', 'up', 'up'), cam('Turn left', 'left', 'left'), cam('Return to view', 'reset', 'reset'), cam('Turn right', 'arrow', 'right'), cam('Turn down', 'down', 'down')),
    h('div', { class: 'zoom' }, cam('Zoom out', 'minus', 'out'), h('span', { text: 'Zoom' }), cam('Zoom in', 'plus', 'in')),
    h('p', { text: 'You can also drag the watch to turn it, and scroll or pinch to zoom. The mechanism is not affected.' }),
  );
  const menuButton = (id: string, label: string, ic: string) => h('button', { type: 'button', class: 'btn btn-bar', popovertarget: `menu-${id}`, 'data-testid': `menu-${id}` }, icon(ic, 22), h('span', { class: 'btn-label', text: label }));
  const layersBtn = menuButton('layers', 'Layers', 'layers');
  const rotateBtn = menuButton('rotate', 'Rotate', 'rotate');
  const full = h('button', { type: 'button', class: 'btn btn-bar', onclick: () => act.fullscreen(), 'data-testid': 'fullscreen' }, icon('full', 22), h('span', { class: 'btn-label', text: 'Full Screen' }));
  const reset = h('button', { type: 'button', class: 'btn btn-bar', onclick: () => act.reset(), 'data-testid': 'reset', title: 'Back to the beginning: 10:08:00, half wound, running' }, icon('reset', 22), h('span', { class: 'btn-label', text: 'Reset' }));
  for (const [btn, menu] of [[layersBtn, layersMenu], [rotateBtn, rotateMenu]] as const) {
    menu.addEventListener('toggle', (e) => {
      if ((e as ToggleEvent).newState !== 'open') return;
      const b = btn.getBoundingClientRect();
      menu.style.right = `${Math.max(8, innerWidth - b.right)}px`;
      menu.style.bottom = `${innerHeight - b.top + 10}px`;
    });
  }

  const transport = h(
    'footer',
    { class: 'transport', 'aria-label': 'Watch controls' },
    h('div', { class: 't-time' }, h('span', { class: 'cap', text: 'Indicated time' }), time),
    h('div', { class: 't-reserve' }, h('span', { class: 'cap' }, h('span', { class: 'cap-long', text: 'Remaining ' }), 'reserve'), reserve, h('span', { class: 'reserve-bar', 'aria-hidden': 'true' }, reserveFill)),
    h('div', { class: 't-play' }, h('div', { class: 'cluster' }, prev, play, next), status),
    h('div', { class: 't-speed', role: 'group', 'aria-label': 'Speed' }, h('span', { class: 'cap', text: 'Speed' }), h('div', { class: 'segs' }, ...speeds)),
    h('div', { class: 't-view' }, layersBtn, rotateBtn, full, reset),
  );

  const live = h('div', { class: 'sr-only', 'aria-live': 'polite', 'data-testid': 'live' });
  const skip = h('a', { class: 'skip', href: '#panel-body', text: 'Skip to the reading panel' });
  const main = h('main', { class: 'main' }, scene, panel);
  const root = h('div', { class: 'app' }, skip, header, nav, main, transport, layersMenu, rotateMenu, live);

  return {
    root, nav, scene, canvasHost, diagramHost, hero, heroText, heroAction, scope, local, sceneTitle, sceneNo, sceneQ, corner, back, dock, insetFrame, notice, loading,
    panel, tabs, body, time, reserve, reserveFill, prev, next, play, status, layersBtn, rotateBtn, speeds: speeds.map((el, i) => ({ el, value: SPEEDS[i] as Speed })), layersMenu, full, transport, live,
    chapters: chapterButtons as (HTMLButtonElement & { chapter?: ChapterId })[],
  };
}

export type Shell = ReturnType<typeof buildShell>;

export function layersContent(act: Actions, o: { canSeparate: boolean; separated: boolean; groups: LayerGroupId[]; hidden: ReadonlySet<LayerGroupId>; labels: boolean }): Node[] {
  const check = (label: string, checked: boolean, onchange: (v: boolean) => void, id: string) => {
    const input = h('input', { type: 'checkbox', 'data-testid': id });
    input.checked = checked;
    input.addEventListener('change', () => onchange(input.checked));
    return h('label', { class: 'check' }, input, h('span', { text: label }));
  };
  const out: Node[] = [];
  if (o.canSeparate) out.push(check('Separate the layers', o.separated, () => act.toggleSeparated(), 'layer-separate'), h('hr'));
  for (const id of o.groups) out.push(check(LAYER_GROUPS.find((g) => g.id === id)!.name, !o.hidden.has(id), (v) => act.layer(id, v), `layer-${id}`));
  if (o.groups.length) out.push(h('p', { text: 'Hiding a layer only changes the view. The watch keeps running as before.' }), h('hr'));
  out.push(check('Labels', o.labels, (v) => act.labels(v), 'layer-labels'));
  return out;
}
