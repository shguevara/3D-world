import { COMPONENT, type ComponentId } from '../content/components';
import { PHASE_TEXT, TRAIN_STEPS } from '../content/chapters';
import { DEG_PER_RELEASE } from '../core/constants';
import type { Snapshot } from '../core/mechanism';
import { SHAFT, Z } from '../geometry/layout';
import { rad } from '../geometry/vec';
import type { ScenePreset } from '../scene/presets';
import type { Stage } from '../scene/stage';
import { h, s, setAttr, setText, toggleAttr } from './dom';
import { directionOf, period, phaseView } from './format';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Fixed text over the picture that callouts must stay clear of, in scene pixels. */
export interface Reserved {
  title: { right: number; bottom: number };
  corner: { left: number; bottom: number };
  /** Right limit for callouts: the panel, or the linked view. */
  right: number;
  /** Height of the whole picture. */
  height: number;
}

interface Label {
  id: ComponentId;
  el: HTMLButtonElement;
  line: SVGPolylineElement;
  dot: SVGCircleElement;
  w: number;
  h: number;
  side: -1 | 1;
}

/** Callouts pinned to stable component anchors. Plain HTML, so text stays crisp and selectable by keyboard. */
export class Overlay {
  readonly svg = s('svg', { class: 'overlay', 'aria-hidden': 'true' });
  readonly labels = h('div', { class: 'labels', role: 'group', 'aria-label': 'Labels in the view' });
  private list: Label[] = [];
  private layout: 'sides' | 'rows' = 'sides';
  private arrows: { path: SVGPathElement; casing: SVGPathElement; head: SVGPathElement; id: 'barrel' | 'centre' | 'third' | 'fourth' | 'escape'; r: number; z: number; mid: number; half: number; sign: number }[] = [];
  private arrowLayer = s('g', { class: 'arrows' });
  private contact = s('g', { class: 'contact' }, s('circle', { r: 12 }), s('circle', { r: 2.4, class: 'dot' }));
  private entry = h('div', { class: 'pallet-tag' });
  private exit = h('div', { class: 'pallet-tag' });
  private shown = true;
  private within: Box = { x: 0, y: 0, w: 1e5, h: 1e5 };

  constructor(private readonly onSelect: (id: ComponentId) => void) {
    this.svg.append(this.arrowLayer, this.contact);
    this.labels.append(this.entry, this.exit);
    // Each arrow sits on a part of its wheel that no other wheel covers.
    const wheels = [
      ['barrel', 5.3, Z.barrelBottom + 0.1, 68, 36],
      ['centre', 4.5, Z.centreWheel + 0.1, -52, 36],
      ['third', 5.9, Z.thirdWheel + 0.1, 138, 24],
      ['fourth', 5.3, Z.fourthWheel + 0.1, 196, 26],
      ['escape', 3.5, Z.escapeWheel + 0.1, 208, 34],
    ] as const;
    for (const [id, r, z, mid, half] of wheels) {
      const casing = s('path', { class: 'casing' });
      const path = s('path', {});
      const head = s('path', { class: 'head' });
      this.arrowLayer.append(casing, path, head);
      this.arrows.push({ path, casing, head, id, r, z, mid, half, sign: Math.sign(DEG_PER_RELEASE[id]) });
    }
  }

  setPreset(preset: ScenePreset, selected: ComponentId | null, chapter: number, visible: (id: ComponentId) => boolean, show: boolean): void {
    const ids = show ? preset.labels.filter(visible) : [];
    if (selected && visible(selected) && !ids.includes(selected)) ids.push(selected);
    for (const l of this.list) {
      if (ids.includes(l.id)) continue;
      l.el.remove();
      l.line.remove();
      l.dot.remove();
    }
    const keep = new Map(this.list.map((l) => [l.id, l]));
    this.list = ids.map((id) => {
      const old = keep.get(id);
      const step = chapter === 4 ? TRAIN_STEPS.find((t) => t.id === id) : undefined;
      const sub = step ? `${period(step.arbor)} · ${directionOf(step.arbor)}` : '';
      if (old) {
        old.el.querySelector('small')?.remove();
        if (sub) old.el.append(h('small', { text: sub }));
        return old;
      }
      const el = h('button', { type: 'button', class: 'label', 'data-label': id, onclick: () => this.onSelect(id) }, h('span', { text: COMPONENT.get(id)!.name }), sub ? h('small', { text: sub }) : null);
      const line = s('polyline', {});
      const dot = s('circle', { r: 3 });
      this.svg.insertBefore(line, this.arrowLayer);
      this.svg.insertBefore(dot, this.arrowLayer);
      this.labels.append(el);
      return { id, el, line, dot, w: 0, h: 0, side: 1 };
    });
    for (const l of this.list) {
      const on = l.id === selected;
      setAttr(l.el, 'aria-pressed', String(on));
      toggleAttr(l.line, 'data-on', on);
      toggleAttr(l.dot, 'data-on', on);
      l.w = l.el.offsetWidth;
      l.h = l.el.offsetHeight;
    }
    this.layout = preset.labelLayout ?? 'sides';
    this.arrowLayer.style.display = chapter === 4 ? '' : 'none';
    const esc = chapter === 5;
    this.contact.style.display = this.entry.style.display = this.exit.style.display = esc ? '' : 'none';
  }

  /** Fade callouts while layers or the camera are travelling. */
  setTravelling(on: boolean): void {
    if (this.shown === !on) return;
    this.shown = !on;
    toggleAttr(this.svg, 'data-travelling', on);
    toggleAttr(this.labels, 'data-travelling', on);
  }

  place(stage: Stage, free: Box, object: Box, reserved: Reserved): void {
    const pts: { l: Label; a: { x: number; y: number } }[] = [];
    for (const l of this.list) {
      const a = stage.anchor(l.id);
      // Zoomed or panned out of the picture: a callout would point at nothing.
      const off = !a || a.x < 0 || a.y < 0 || a.x > free.x + free.w + 8 || a.y > reserved.height;
      for (const el of [l.el, l.line, l.dot]) toggleAttr(el, 'data-off', off);
      if (!off) pts.push({ l, a });
    }
    this.within = { x: free.x, y: Math.max(free.y, reserved.title.bottom), w: Math.min(free.x + free.w, reserved.right) - free.x, h: free.y + free.h - Math.max(free.y, reserved.title.bottom) };
    if (this.layout === 'rows') this.placeRows(pts, free, reserved);
    else this.placeSides(pts, free, object, reserved);
    this.placeArrows(stage);
  }

  private placeSides(pts: { l: Label; a: { x: number; y: number } }[], free: Box, object: Box, reserved: Reserved): void {
    const cx = object.x + object.w / 2;
    const cy = object.y + object.h / 2;
    for (const p of pts) if (Math.abs(p.a.x - cx) > 14) p.l.side = p.a.x < cx ? -1 : 1;
    for (const side of [-1, 1] as const) {
      const col = pts.filter((p) => p.l.side === side).sort((a, b) => a.a.y - b.a.y);
      const ys = col.map((p) => cy + (p.a.y - cy) * 1.2 - p.l.h / 2);
      const gap = 8;
      const left = (l: Label) => (side < 0 ? Math.max(free.x + 6, object.x - l.w * 0.55) : Math.min(free.x + free.w - l.w - 6, object.x + object.w - l.w * 0.45));
      const underTitle = side < 0 && col.some((p) => left(p.l) < reserved.title.right + 8);
      const lo = side > 0 ? Math.max(free.y + 4, reserved.corner.bottom + 8) : Math.max(free.y + 30, underTitle ? reserved.title.bottom + 8 : 0);
      const hi = free.y + free.h - 4;
      for (let i = 0; i < col.length; i++) ys[i] = Math.max(ys[i]!, i ? ys[i - 1]! + col[i - 1]!.l.h + gap : lo);
      for (let i = col.length - 1; i >= 0; i--) ys[i] = Math.min(ys[i]!, (i < col.length - 1 ? ys[i + 1]! - gap : hi) - col[i]!.l.h);
      col.forEach((p, i) => {
        const x = left(p.l);
        const y = ys[i]!;
        const ex = side < 0 ? x + p.l.w : x;
        const ey = y + p.l.h / 2;
        this.write(p.l, x, y, [[ex, ey], [ex - side * 12, ey], [p.a.x, p.a.y]], p.a);
      });
    }
  }

  private placeRows(pts: { l: Label; a: { x: number; y: number } }[], free: Box, reserved: Reserved): void {
    const sorted = [...pts].sort((a, b) => a.a.x - b.a.x);
    for (const row of [0, 1]) {
      const items = sorted.filter((_, i) => i % 2 === row);
      const gap = 10;
      const limit = Math.min(free.x + free.w, reserved.right) - 6;
      const xs = items.map((p) => p.a.x - p.l.w / 2);
      for (let i = 0; i < items.length; i++) xs[i] = Math.max(xs[i]!, i ? xs[i - 1]! + items[i - 1]!.l.w + gap : free.x + 6);
      for (let i = items.length - 1; i >= 0; i--) xs[i] = Math.min(xs[i]!, (i < items.length - 1 ? xs[i + 1]! - gap : limit) - items[i]!.l.w);
      items.forEach((p, i) => {
        const top = row === 0;
        const x = xs[i]!;
        const y = top ? Math.max(free.y + 4, x + p.l.w > reserved.corner.left - 8 ? reserved.corner.bottom + 8 : 0) : free.y + free.h - p.l.h - 4;
        const sx = Math.min(Math.max(p.a.x, x + 12), x + p.l.w - 12);
        const ey = top ? y + p.l.h : y;
        this.write(p.l, x, y, [[sx, ey], [sx, ey + (top ? 10 : -10)], [p.a.x, p.a.y]], p.a);
      });
    }
  }

  private write(l: Label, x: number, y: number, line: [number, number][], a: { x: number; y: number }): void {
    l.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    setAttr(l.line, 'points', line.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' '));
    setAttr(l.dot, 'cx', a.x.toFixed(1));
    setAttr(l.dot, 'cy', a.y.toFixed(1));
  }

  private placeArrows(stage: Stage): void {
    if (this.arrowLayer.style.display === 'none') return;
    for (const a of this.arrows) {
      const c = SHAFT[a.id];
      // Clockwise from the dial is a decreasing mathematical angle.
      const from = rad(a.mid + a.sign * a.half);
      const to = rad(a.mid - a.sign * a.half);
      const at = (t: number, r = a.r) => stage.project(c[0] + r * Math.cos(t), c[1] + r * Math.sin(t), a.z);
      const pts = Array.from({ length: 15 }, (_, i) => at(from + ((to - from) * i) / 14));
      const d = `M${pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}`;
      setAttr(a.path, 'd', d);
      setAttr(a.casing, 'd', d);
      const e = pts[14]!;
      const b = pts[12]!;
      const len = Math.hypot(e.x - b.x, e.y - b.y) || 1;
      const ux = (e.x - b.x) / len;
      const uy = (e.y - b.y) / len;
      const centre = stage.project(c[0], c[1], a.z);
      const k = Math.min(8, 2.2 + Math.hypot(e.x - centre.x, e.y - centre.y) * 0.075);
      setAttr(a.head, 'd', `M${(e.x + ux * k * 1.5).toFixed(1)} ${(e.y + uy * k * 1.5).toFixed(1)}L${(e.x - uy * k).toFixed(1)} ${(e.y + ux * k).toFixed(1)}L${(e.x + uy * k).toFixed(1)} ${(e.y - ux * k).toFixed(1)}Z`);
    }
  }

  highlightArrow(id: ComponentId | null): void {
    const arbor = TRAIN_STEPS.find((t) => t.id === id)?.arbor;
    for (const a of this.arrows) {
      const dim = !!arbor && a.id !== arbor;
      toggleAttr(a.path, 'data-dim', dim);
      toggleAttr(a.casing, 'data-dim', dim);
      toggleAttr(a.head, 'data-dim', dim);
    }
  }

  /** Escapement marks follow the same snapshot as the meshes. */
  escapement(stage: Stage, st: Snapshot): void {
    const fast = st.transport === 'playing' && st.speed === 1 && st.status === 'running';
    const at = fast ? null : stage.contact(st);
    this.contact.style.visibility = at ? '' : 'hidden';
    if (at) setAttr(this.contact, 'transform', `translate(${at.x.toFixed(1)} ${at.y.toFixed(1)})`);
    const v = phaseView(st);
    for (const [id, el, local] of [
      ['entry', this.entry, [3.05, 3.15]],
      ['exit', this.exit, [-3.05, 3.15]],
    ] as const) {
      const p = stage.escapementPoint(local);
      const holding = !fast && st.lockedOn === id;
      const pushing = !fast && !st.lockedOn && v.pallet === id && st.phase === 'impulse';
      setText(el, `${id === 'entry' ? 'Entry' : 'Exit'} pallet${holding ? ': holding' : pushing ? ': being pushed' : ''}`);
      toggleAttr(el, 'data-on', holding || pushing);
      const w = this.within;
      toggleAttr(el, 'data-off', p.x < w.x + 50 || p.x > w.x + w.w - 50 || p.y < w.y + 12 || p.y > w.y + w.h - 12);
      el.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(-50%, -50%)`;
    }
  }
}

/** Which side of the watch the visitor is looking at, and where the crown is. */
export class Compass {
  private needle = s('g', {}, s('rect', { x: 8.2, y: -2, width: 3.4, height: 4, rx: 0.8 }));
  private side = h('b', {});
  private crown = h('span', {});
  readonly el = h('div', { class: 'compass', 'data-testid': 'compass' }, s('svg', { viewBox: '-13 -13 26 26', width: 26, height: 26, 'aria-hidden': 'true' }, s('circle', { r: 8 }), this.needle), h('span', { class: 'compass-text' }, this.side, this.crown));

  update(stage: Stage): void {
    const o = stage.director.orientation();
    const facing = Math.cos(rad(o.yaw)) * Math.cos(rad(o.pitch));
    const c = stage.project(0, 0, -2);
    const k = stage.project(16, 0, -2);
    const a = Math.atan2(k.y - c.y, k.x - c.x);
    setAttr(this.needle, 'transform', `rotate(${((a * 180) / Math.PI).toFixed(0)})`);
    setText(this.side, facing > 0.35 ? 'Dial side' : facing < -0.35 ? 'Movement side' : 'From the edge');
    const dirs = ['right', 'lower right', 'below', 'lower left', 'left', 'upper left', 'above', 'upper right'];
    setText(this.crown, `Crown ${dirs[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8]}`);
  }
}

export const causeText = (st: Snapshot): string => PHASE_TEXT.find((p) => p.id === phaseView(st).id)!.short;
