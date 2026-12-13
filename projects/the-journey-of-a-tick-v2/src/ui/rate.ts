import { rateError, SECONDS_PER_DAY } from '../core/rate';
import { h, s, setAttr } from './dom';

const W = 460;
const H = 210;
const M = { l: 50, r: 16, t: 14, b: 34 };
const MAX_PPM = 200;

const signed = (v: number, digits = 1): string => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(digits)}`;
const words = (v: number): string => (Math.abs(v) < 0.005 ? 'exactly on time' : `${Math.abs(v).toFixed(Math.abs(v) < 10 ? 2 : 1)} s ${v > 0 ? 'ahead' : 'behind'}`);

const niceStep = (span: number): number => {
  const raw = span / 4;
  const p = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 5, 10].map((k) => k * p).find((k) => k >= raw)!;
};

/** A 2D side experiment. It has its own inputs and never touches the running watch. */
export function rateExperiment(): HTMLElement {
  let ppm = 100;
  let days = 7;

  const slider = (id: string, label: string, min: number, max: number, step: number, value: number, set: (v: number) => void, show: (v: number) => string) => {
    const out = h('output', { for: id, text: show(value) });
    const input = h('input', { type: 'range', id, min, max, step, value, 'data-testid': id });
    input.addEventListener('input', () => {
      const v = Number(input.value);
      out.textContent = show(v);
      setAttr(input, 'aria-valuetext', show(v));
      set(v);
      draw();
    });
    setAttr(input, 'aria-valuetext', show(value));
    return h('div', { class: 'range' }, h('label', { for: id, text: label }), out, input);
  };

  const grid = s('g', {});
  const line = s('line', { class: 'rate-line' });
  const end = s('circle', { r: 5, class: 'rate-end' });
  const hair = s('line', { class: 'rate-hair' });
  const spot = s('circle', { r: 4.5, class: 'rate-end' });
  const hover = s('g', { visibility: 'hidden' }, hair, spot);
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'rate-chart', role: 'img' }, grid, line, end, hover);
  const tip = h('div', { class: 'rate-tip', hidden: true });
  const result = h('p', { class: 'rate-result', role: 'status', 'data-testid': 'rate-result' });
  const cells = [1, 7, 30].map((d) => ({ d, el: h('td', { 'data-testid': `rate-${d}` }) }));

  const x = (d: number) => M.l + ((W - M.l - M.r) * d) / days;
  const limit = () => rateError(MAX_PPM, days * SECONDS_PER_DAY);
  const y = (v: number) => M.t + ((H - M.t - M.b) * (limit() - v)) / (2 * limit());

  function draw(): void {
    const step = niceStep(2 * limit());
    const parts: Element[] = [];
    for (let v = -Math.floor(limit() / step) * step; v <= limit() + 1e-9; v += step) {
      const zero = Math.abs(v) < step / 1e6;
      parts.push(
        s('line', { x1: M.l, x2: W - M.r, y1: y(v), y2: y(v), class: zero ? 'rate-zero' : 'rate-grid' }),
        s('text', { x: M.l - 8, y: y(v) + 4, 'text-anchor': 'end' }, zero ? '0 s' : signed(v, step < 1 ? 1 : 0)),
      );
    }
    const every = days <= 8 ? 1 : days <= 16 ? 2 : 5;
    for (let d = 0; d <= days; d += every) parts.push(s('text', { x: x(d), y: H - 12, 'text-anchor': d === 0 ? 'start' : 'middle' }, d === 0 ? 'Day 0' : String(d)));
    grid.replaceChildren(...parts);
    const total = rateError(ppm, days * SECONDS_PER_DAY);
    for (const [k, v] of Object.entries({ x1: x(0), y1: y(0), x2: x(days), y2: y(total) })) line.setAttribute(k, v.toFixed(2));
    setAttr(end, 'cx', x(days).toFixed(2));
    setAttr(end, 'cy', y(total).toFixed(2));
    const perDay = rateError(ppm, SECONDS_PER_DAY);
    result.textContent = `After ${days} ${days === 1 ? 'day' : 'days'}: ${words(total)}. That is ${signed(perDay, 2)} s a day.`;
    setAttr(svg, 'aria-label', `Line chart of accumulated error over ${days} days at ${signed(ppm, 0)} parts per million. It starts at zero and ends ${words(total)}.`);
    for (const c of cells) c.el.textContent = `${signed(rateError(ppm, c.d * SECONDS_PER_DAY), 2)} s`;
    hide();
  }

  const hide = () => {
    hover.setAttribute('visibility', 'hidden');
    tip.hidden = true;
  };
  svg.addEventListener('pointermove', (e) => {
    const r = svg.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const d = Math.min(days, Math.max(0, ((px - M.l) / (W - M.l - M.r)) * days));
    const v = rateError(ppm, d * SECONDS_PER_DAY);
    for (const [k, n] of Object.entries({ x1: x(d), x2: x(d), y1: M.t, y2: H - M.b })) hair.setAttribute(k, n.toFixed(2));
    setAttr(spot, 'cx', x(d).toFixed(2));
    setAttr(spot, 'cy', y(v).toFixed(2));
    hover.setAttribute('visibility', 'visible');
    tip.hidden = false;
    tip.replaceChildren(h('b', { text: words(v) }), h('span', { text: `Day ${d.toFixed(1)}` }));
    const left = (x(d) / W) * r.width;
    tip.style.left = `${Math.min(r.width - tip.offsetWidth - 4, Math.max(4, left + 12))}px`;
    tip.style.top = `${Math.max(0, (y(v) / H) * r.height - tip.offsetHeight - 12)}px`;
  });
  svg.addEventListener('pointerleave', hide);

  const el = h(
    'section',
    { class: 'rate', id: 'rate-experiment' },
    h('h3', { text: 'Experiment: a tiny rate error' }),
    h('p', { text: 'Suppose a watch always ran a few parts per million fast or slow. How far off would it be after some days?' }),
    slider('rate-ppm', 'Rate error', -MAX_PPM, MAX_PPM, 10, ppm, (v) => (ppm = v), (v) => `${signed(v, 0)} ppm`),
    slider('rate-days', 'Time', 1, 30, 1, days, (v) => (days = v), (v) => `${v} ${v === 1 ? 'day' : 'days'}`),
    result,
    h('figure', { class: 'rate-figure' }, h('figcaption', { text: 'Accumulated error in seconds. Up is ahead of true time.' }), svg, tip),
    h('table', { class: 'data-table' }, h('caption', { text: 'Same error over other spans' }), h('tbody', {}, ...cells.map((c) => h('tr', {}, h('th', { scope: 'row', text: c.d === 1 ? '1 day' : `${c.d} days` }), c.el)))),
    h('p', { class: 'note', text: 'Assumes the error stays constant, which no real watch does. This does not change the watch in the view, and it says nothing about how accurate a real ETA 6497-1 is.' }),
  );
  draw();
  return el;
}
