import { handAngles, trainAngles } from '../core/kinematics';
import type { Snapshot } from '../core/mechanism';
import {
  BANKING_PINS,
  ESC,
  escapementPose,
  escapeWheelOutline,
  forkOutline,
  jewelOutline,
  STONES,
} from '../geometry/escapement2d';
import { ESCAPEMENT_LINE, outline, SHAFT, toMath, type GearId } from '../geometry/layout';
import { hairspringPoint, MAINSPRING, mainspringShape } from '../geometry/spirals';
import { arc, deg, polar, rad, TAU, toPath, type V2 } from '../geometry/vec';
import { gearOutline } from '../geometry/gears2d';
import type { ChapterId } from '../scene/presets';
import type { Region } from '../app/state';
import type { ComponentId } from '../content/components';
import { s, setAttr } from './dom';

/**
 * Two-dimensional companion to the 3D scene. Built from the same outlines and driven by the
 * same snapshots, it carries the whole learning task when WebGL is missing or not wanted.
 */
export interface LiveDiagram {
  el: Element;
  update(s: Snapshot, selected?: ComponentId | null): void;
}

const AMBER = '#d7ac66';
const CYAN = '#77b9d8';
const IVORY = '#f0ece1';
const MUTED = '#8b95a0';
const RUBY = '#d8476b';

const line = (pts: readonly V2[]) => `M${pts.map((p) => `${p[0].toFixed(3)} ${p[1].toFixed(3)}`).join('L')}`;
const turn = (el: Element, a: number, c: V2 = [0, 0]) => setAttr(el, 'transform', `translate(${c[0]} ${c[1]}) rotate(${deg(a).toFixed(4)})`);

/** y points up in model space, so groups are flipped once and text is flipped back. */
const label = (p: V2, text: string, size: number, color = IVORY, anchor = 'middle') =>
  s('text', { transform: `translate(${p[0]} ${p[1]}) scale(1 -1)`, 'font-size': size, fill: color, 'text-anchor': anchor, 'dominant-baseline': 'middle', class: 'dg-text' }, text);

const frame = (view: [number, number, number, number], title: string, ...children: Element[]) => {
  const [x, y, w, hh] = view;
  return s('svg', { viewBox: `${x} ${-y - hh} ${w} ${hh}`, role: 'img', 'aria-label': title, class: 'diagram' }, s('g', { transform: 'scale(1 -1)' }, ...children));
};

function wheel(id: GearId, color: string, hub: number, spokes = 5): SVGGElement {
  const pts = outline(id);
  const rIn = Math.min(...pts.map((p) => Math.hypot(p[0], p[1])));
  const g = s('g', {});
  if (spokes === 0) {
    g.append(s('path', { d: toPath(pts), fill: color }), s('circle', { r: hub, fill: '#171d23' }));
    return g;
  }
  g.append(s('path', { d: `${toPath(pts)}${toPath(arc(rIn * 0.86, 0, TAU, 60).reverse())}`, fill: color, 'fill-opacity': 0.85, 'fill-rule': 'evenodd' }));
  for (let i = 0; i < spokes; i++) {
    const p = polar(rIn * 0.87, (i / spokes) * TAU);
    g.append(s('line', { x1: 0, y1: 0, x2: p[0], y2: p[1], stroke: color, 'stroke-width': rIn * 0.09, 'stroke-opacity': 0.85 }));
  }
  g.append(s('circle', { r: hub, fill: color }));
  return g;
}

function hands(scale: number): { group: SVGGElement; update(q: number): void } {
  const hour = s('path', { d: `M-.34 -1.6L-.4 1L-.9 5.400L0 10.600L.9 5.400L.4 1L.34 -1.600Z`, fill: '#6fa4e6' });
  const minute = s('path', { d: `M-.28 -1.8L-.3 1L-.7 9L0 16.200L.7 9L.3 1L.28 -1.800Z`, fill: '#8fbcf0' });
  const second = s('path', { d: `M-.18 -1.5L-.1 0L0 4.300L.1 0L.18 -1.500Z`, fill: '#8fbcf0' });
  const g = s('g', { transform: `scale(${scale})` }, second, hour, minute, s('circle', { r: 1, fill: '#8fbcf0' }));
  return {
    group: g,
    update(q) {
      const a = handAngles(q);
      turn(hour, toMath(a.hour));
      turn(minute, toMath(a.minute));
      turn(second, toMath(a.second), SHAFT.fourth);
    },
  };
}

export function dialDiagram(): LiveDiagram {
  const g: Element[] = [s('circle', { r: 18.2, fill: '#1d242b', stroke: MUTED, 'stroke-width': 0.3 })];
  for (let i = 0; i < 60; i++) {
    const a = rad(90 - i * 6);
    const five = i % 5 === 0;
    const p = polar(five ? 15.8 : 16.5, a);
    const q = polar(17.3, a);
    g.push(s('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: IVORY, 'stroke-width': five ? 0.3 : 0.1 }));
  }
  for (let i = 1; i <= 12; i++) if (i !== 9) g.push(label(polar(13.4, rad(90 - i * 30)), String(i), 3));
  g.push(s('circle', { cx: SHAFT.fourth[0], r: 4.9, fill: '#171d23', stroke: MUTED, 'stroke-width': 0.12 }));
  for (let i = 0; i < 12; i++) {
    const a = rad(90 - i * 30);
    const p = polar(4, a);
    const q = polar(4.6, a);
    g.push(s('line', { x1: SHAFT.fourth[0] + p[0], y1: p[1], x2: SHAFT.fourth[0] + q[0], y2: q[1], stroke: IVORY, 'stroke-width': 0.12 }));
  }
  const hd = hands(1);
  g.push(hd.group);
  g.push(s('rect', { x: 18.4, y: -2, width: 3.4, height: 4, rx: 0.7, fill: MUTED }));
  return { el: frame([-22, -20, 46, 40], 'Watch dial with hour, minute and small seconds hands, driven by the model', ...g), update: (st) => hd.update(st.q) };
}

/** Plan of the whole movement seen from the dial. A region or a selected wheel stands out, the rest steps back. */
export function planDiagram(mode: 'map' | 'train', region: Region | null = null): LiveDiagram {
  const gear = (id: GearId, at: V2, color: string, hub: number) => {
    const g = wheel(id, color, hub, id === 'barrel' ? 0 : 5);
    g.setAttribute('transform', `translate(${at[0]} ${at[1]})`);
    return g;
  };
  const barrel = gear('barrel', SHAFT.barrel, AMBER, 1.7);
  const centre = gear('centre', SHAFT.centre, '#c79a52', 0.9);
  const third = gear('third', SHAFT.third, '#b98c46', 0.9);
  const fourth = gear('fourth', SHAFT.fourth, '#d0a55c', 0.8);
  const escape = s('g', {}, s('path', { d: toPath(escapeWheelOutline), fill: IVORY, 'fill-opacity': 0.9 }), s('circle', { r: 1.5, fill: '#171d23' }), s('circle', { r: 0.5, fill: IVORY }));
  const regulator = s('g', { transform: `translate(${SHAFT.escape[0]} ${SHAFT.escape[1]}) rotate(${deg(ESCAPEMENT_LINE) - 90})` });
  const fork = s('path', { d: toPath(forkOutline), fill: CYAN });
  const balance = s('g', {}, s('circle', { r: 4.95, fill: 'none', stroke: CYAN, 'stroke-width': 0.55 }), ...[0, 120, 240].map((a) => s('line', { x2: polar(4.8, rad(a + 90))[0], y2: polar(4.8, rad(a + 90))[1], stroke: CYAN, 'stroke-width': 0.3 })));
  regulator.append(balance, fork);

  const arrows = s('g', {});
  const note = (p: V2, text: string, color = IVORY) => label(p, text, 1.35, color);
  const texts =
    mode === 'map'
      ? [note([7.6, 17.6], 'Energy storage', AMBER), note([-11.6, 10.6], 'Transmission', AMBER), note([7.4, -13.6], 'Regulation', CYAN), note([7.2, -4.4], 'Hands turn here', IVORY)]
      : [note([SHAFT.barrel[0], SHAFT.barrel[1] + 3.3], 'Barrel, 8 h', '#12161b'), note([8.6, -5.4], 'Centre, 1 h'), note([-11.6, 10.4], 'Third, 7.5 min'), note([-13.8, -6], 'Fourth, 60 s'), note([-11.9, -9.2], 'Escape, 6 s')];
  if (mode === 'map') {
    arrows.append(s('path', { d: 'M4.2 -3.7L.8 -.9', stroke: IVORY, 'stroke-width': 0.14 }), s('circle', { r: 0.55, fill: IVORY }));
  } else {
    // Counter-clockwise on the page is anticlockwise seen from the dial.
    for (const [at, r, sign, mid, half] of [[SHAFT.barrel, 5.4, 1, 20, 34], [SHAFT.centre, 7.1, -1, -38, 20], [SHAFT.third, 6.2, 1, 132, 20], [SHAFT.fourth, 5.6, -1, 186, 22], [SHAFT.escape, 3.6, 1, 232, 24]] as const) {
      const a0 = rad(mid - sign * half);
      const a1 = rad(mid + sign * half);
      const end = polar(r, a1);
      const dark = at === SHAFT.barrel;
      const color = dark ? '#12161b' : IVORY;
      arrows.append(s('path', { d: line(arc(r, a0, a1, 14)), fill: 'none', stroke: color, 'stroke-width': 0.28, transform: `translate(${at[0]} ${at[1]})` }));
      const t = polar(1, a1 + (sign * Math.PI) / 2);
      const n = polar(1, a1);
      const k = 0.62;
      const tri: V2[] = [[end[0] + t[0] * k * 1.7, end[1] + t[1] * k * 1.7], [end[0] + n[0] * k, end[1] + n[1] * k], [end[0] - n[0] * k, end[1] - n[1] * k]];
      arrows.append(s('path', { d: toPath(tri), fill: color, transform: `translate(${at[0]} ${at[1]})` }));
    }
  }
  const rim = s('circle', { r: 18.3, fill: '#161c22', stroke: MUTED, 'stroke-width': 0.12 });
  const members: [SVGElement, Region, ComponentId][] = [[barrel, 'energy', 'barrel'], [centre, 'transmission', 'centreWheel'], [third, 'transmission', 'thirdWheel'], [fourth, 'transmission', 'fourthWheel'], [escape, 'transmission', 'escapeWheel'], [regulator, 'regulation', 'balance']];
  return {
    el: frame(
      [-20, -20, 40, 40],
      mode === 'map'
        ? 'Plan of the movement: barrel at upper right, wheels at the left, balance below'
        : 'Plan of the gear train from barrel to escape wheel with turning directions and times per turn',
      rim, third, fourth, barrel, escape, regulator, centre, arrows, ...texts,
    ),
    update(st, selected = null) {
      const picked = members.some((m) => m[2] === selected);
      for (const [el, r, id] of members) setAttr(el, 'opacity', (picked ? id === selected : !region || r === region) ? '1' : '0.28');
      const t = trainAngles(st.q);
      turn(barrel, toMath(t.barrel), SHAFT.barrel);
      turn(centre, toMath(t.centre), SHAFT.centre);
      turn(third, toMath(t.third), SHAFT.third);
      turn(fourth, toMath(t.fourth), SHAFT.fourth);
      const e = escapementPose(st);
      turn(escape, e.wheel + ESCAPEMENT_LINE - Math.PI / 2, SHAFT.escape);
      turn(fork, e.fork, ESC.palletPivot);
      turn(balance, e.balance, ESC.balancePivot);
    },
  };
}

export function barrelDiagram(): LiveDiagram {
  const drum = s('g', {}, s('path', { d: `${toPath(outline('barrel'))}${toPath(arc(7.25, 0, TAU, 90).reverse())}`, fill: AMBER, 'fill-rule': 'evenodd' }));
  const spring = s('path', { fill: 'none', stroke: '#c9d6e6', 'stroke-width': 0.15 });
  const arbor = s('g', {}, s('circle', { r: MAINSPRING.arbor, fill: '#7d8792' }), s('rect', { x: -0.6, y: -0.6, width: 1.2, height: 1.2, fill: '#c9d0d8' }));
  let shown = -1;
  return {
    el: frame(
      [-13, -10.5, 26, 21],
      'The barrel seen from above: the mainspring coils between the arbor in the middle and the drum wall',
      s('circle', { r: 7.2, fill: '#171d23' }), drum, spring, arbor,
      label([0, -9.6], 'Drum turns while running', 0.8, MUTED), label([0, 9.5], 'Arbor turns while winding', 0.8, MUTED),
    ),
    update(st) {
      const a = toMath(trainAngles(st.q).barrel);
      turn(drum, a);
      turn(spring, a);
      turn(arbor, st.arborTurns * TAU);
      if (Math.abs(st.reserveRatio - shown) > 5e-4) {
        shown = st.reserveRatio;
        spring.setAttribute('d', line(mainspringShape(shown, 560).points));
      }
    },
  };
}

export function escapementDiagram(): LiveDiagram {
  const w = s('g', {}, s('path', { d: `${toPath(escapeWheelOutline)}${toPath(arc(1.55, 0, TAU, 40).reverse())}`, fill: '#cfd4da', 'fill-rule': 'evenodd' }), s('circle', { r: 0.4, fill: '#cfd4da' }));
  const entry = s('path', { d: toPath(STONES.entry.outline), fill: RUBY });
  const exit = s('path', { d: toPath(STONES.exit.outline), fill: RUBY });
  const fork = s('g', {}, s('path', { d: toPath(forkOutline), fill: '#9aa5b1' }), entry, exit, s('circle', { r: 0.2, fill: '#12161b' }));
  const roller = s('g', {}, s('circle', { r: ESC.rollerRadius, fill: '#27506a', 'fill-opacity': 0.75 }), s('circle', { r: 4.95, fill: 'none', stroke: CYAN, 'stroke-width': 0.4 }), s('line', { y1: -4.7, y2: 4.7, stroke: CYAN, 'stroke-width': 0.22 }), s('path', { d: toPath(jewelOutline), fill: RUBY }), s('circle', { r: 0.25, fill: IVORY }));
  const hair = s('path', { fill: 'none', stroke: CYAN, 'stroke-width': 0.07 });
  const pins = BANKING_PINS.map((p) => s('circle', { cx: p.centre[0], cy: p.centre[1], r: p.radius, fill: MUTED }));
  const g = s('g', { transform: 'rotate(-90)' }, s('g', { transform: `translate(0 ${ESC.balancePivot[1]})` }, hair), roller, w, ...pins, fork);
  const entryText = label([4.0, -2.9], 'Entry pallet', 0.46);
  const exitText = label([4.0, 2.95], 'Exit pallet', 0.46);
  return {
    el: frame([-3.4, -5.6, 16.6, 11.2], 'Escapement: escape wheel at left, pallet fork in the middle, balance at right', g, entryText, exitText, label([-0.75, -3.5], 'Escape wheel', 0.46, MUTED), label([7.6, 5.35], 'Balance and hairspring', 0.46, CYAN)),
    update(st) {
      const e = escapementPose(st);
      turn(w, e.wheel);
      turn(fork, e.fork, ESC.palletPivot);
      turn(roller, e.balance, ESC.balancePivot);
      hair.setAttribute('d', line(Array.from({ length: 641 }, (_, i) => hairspringPoint(i / 640, e.balance, 0.6))));
      // Both labels would flicker at full speed, so they only light up when they can be read.
      const readable = !(st.transport === 'playing' && st.speed === 1 && st.status !== 'stopped' && st.status !== 'depleted');
      const active = st.lockedOn ?? st.activePallet;
      for (const [el, side, name] of [[entryText, 'entry', 'Entry pallet'], [exitText, 'exit', 'Exit pallet']] as const) {
        const on = readable && side === active;
        setAttr(el, 'fill', on ? AMBER : IVORY);
        const t = on ? `${name}: ${st.lockedOn ? 'holding' : st.phase === 'impulse' ? 'being pushed' : 'released'}` : name;
        const node = el.querySelector('text') ?? el;
        if (node.textContent !== t) node.textContent = t;
      }
    },
  };
}

export function diagramFor(chapter: ChapterId): LiveDiagram {
  switch (chapter) {
    case 1:
      return dialDiagram();
    case 2:
      return planDiagram('map');
    case 3:
      return barrelDiagram();
    case 4:
      return planDiagram('train');
    case 5:
      return escapementDiagram();
    case 6:
      return dialDiagram();
  }
}

// ---- the four-step chain, drawn from the model's own outlines --------------------

const GEAR_ICON = (() => {
  const g = gearOutline({ teeth: 18, module: 1, mateTeeth: 12, thickness: 0.46, addendum: 1, dedendum: 1.2, detail: 3 });
  return `${toPath(g, 2)}${toPath(arc(5.6, 0, TAU, 30).reverse(), 2)}`;
})();

export function chainIcon(id: string): SVGSVGElement {
  const svg = s('svg', { viewBox: '-16 -16 32 32', 'aria-hidden': 'true', class: 'chain-icon' });
  if (id === 'store') {
    const pts = mainspringShape(0.75, 420).points.map((p): V2 => [p[0] * 1.72, p[1] * 1.72]);
    svg.append(s('circle', { r: 13.8, fill: 'rgba(215,172,102,.1)', stroke: AMBER, 'stroke-width': 1.3 }), s('path', { d: line(pts), fill: 'none', stroke: AMBER, 'stroke-width': 0.42 }), s('circle', { r: 2.4, fill: AMBER }));
  } else if (id === 'transmit') {
    const gear = (x: number, y: number, r: number, k: number) => {
      const g = s('g', { transform: `translate(${x} ${y}) scale(${k}) rotate(${r})` }, s('path', { d: GEAR_ICON, fill: AMBER, 'fill-rule': 'evenodd' }), s('circle', { r: 1.9, fill: AMBER }));
      for (let i = 0; i < 5; i++) g.append(s('line', { x2: 6 * Math.cos((i / 5) * TAU), y2: 6 * Math.sin((i / 5) * TAU), stroke: AMBER, 'stroke-width': 1.1 }));
      return g;
    };
    svg.append(gear(0, -6.2, 0, 0.72), gear(-7.3, 6, 10, 0.72), gear(7.3, 6, 10, 0.72));
  } else if (id === 'control') {
    const k = 3;
    const pose = escapementPose({ qAbs: 1, activePallet: 'entry', u: 0.5, balance: 0.2 });
    const g = s('g', { transform: `translate(0 7.6) scale(${k} ${-k})` });
    g.append(
      s('path', { d: `${toPath(escapeWheelOutline)}${toPath(arc(1.6, 0, TAU, 30).reverse())}`, fill: '#cfd4da', 'fill-rule': 'evenodd', transform: `rotate(${deg(pose.wheel)})` }),
      s('g', { transform: `translate(${ESC.palletPivot[0]} ${ESC.palletPivot[1]}) rotate(${deg(pose.fork)})` }, s('path', { d: toPath(forkOutline), fill: '#8fa0b0' }), s('path', { d: toPath(STONES.entry.outline), fill: RUBY }), s('path', { d: toPath(STONES.exit.outline), fill: RUBY })),
      s('circle', { r: 0.5, fill: '#cfd4da' }),
    );
    svg.append(g);
  } else {
    const pts = Array.from({ length: 220 }, (_, i) => hairspringPoint(i / 219, 0, 0.8)).map((p): V2 => [p[0] * 2.6, p[1] * 2.6]);
    svg.append(
      s('circle', { r: 13.4, fill: 'rgba(119,185,216,.1)', stroke: CYAN, 'stroke-width': 1.9 }),
      ...[90, 210, 330].map((a) => s('line', { x2: 13 * Math.cos(rad(a)), y2: -13 * Math.sin(rad(a)), stroke: CYAN, 'stroke-width': 1.1 })),
      s('path', { d: line(pts), fill: 'none', stroke: CYAN, 'stroke-width': 0.38 }),
      s('circle', { r: 1.7, fill: CYAN }),
    );
  }
  return svg;
}
