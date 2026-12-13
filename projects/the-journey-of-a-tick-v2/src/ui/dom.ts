type Child = Node | string | number | null | undefined | false;
type Props = Record<string, unknown>;

const SVG_NS = 'http://www.w3.org/2000/svg';

function apply(el: Element, props: Props): void {
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'text') el.textContent = String(v);
    else if (k === 'class') el.setAttribute('class', String(v));
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, String(v));
  }
}

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  apply(el, props);
  for (const c of children) if (c !== null && c !== undefined && c !== false) el.append(c instanceof Node ? c : String(c));
  return el;
}

export function s<K extends keyof SVGElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  apply(el, props);
  for (const c of children) if (c !== null && c !== undefined && c !== false) el.append(c instanceof Node ? c : String(c));
  return el;
}

/** Write text only when it changed, so live values cost nothing while they are steady. */
export function setText(el: Element, text: string): void {
  if (el.textContent !== text) el.textContent = text;
}

export function setAttr(el: Element, name: string, value: string): void {
  if (el.getAttribute(name) !== value) el.setAttribute(name, value);
}

export const toggleAttr = (el: Element, name: string, on: boolean): void => {
  if (el.hasAttribute(name) !== on) el.toggleAttribute(name, on);
};

const ICONS: Record<string, string> = {
  info: '<circle cx="12" cy="12" r="9.2"/><path d="M12 11v5.4M12 7.6v.2"/>',
  book: '<path d="M12 6.5C10 5 7 4.6 3.5 5v13c3.500-.4 6.500 0 8.500 1.500 2-1.500 5-1.900 8.500-1.500V5C17 4.600 14 5 12 6.500zM12 6.500v13"/>',
  gear: '<circle cx="12" cy="12" r="3.200"/><path d="M12 2.800l1.300 2.600 2.900-.700.400 2.900 2.900.600-.900 2.800 2.300 1.900-2.300 1.900.900 2.800-2.900.600-.400 2.900-2.900-.700L12 21.200l-1.300-2.600-2.900.700-.400-2.900-2.900-.600.900-2.800L3.100 12l2.300-1.900-.900-2.800 2.900-.600.400-2.900 2.900.700z"/>',
  layers: '<path d="M12 3.500l8.500 4.300L12 12 3.500 7.800zM3.500 12l8.500 4.300 8.500-4.300M3.500 16.200l8.500 4.300 8.500-4.300"/>',
  bars: '<path d="M4 20h16M5.500 20v-8h3v8M10.500 20V5h3v15M15.500 20v-5h3v5"/>',
  rotate: '<path d="M12 3v18M3 12h18M9.500 5.500L12 3l2.500 2.500M9.500 18.500L12 21l2.500-2.500M5.500 9.500L3 12l2.500 2.500M18.500 9.500L21 12l-2.500 2.500"/>',
  full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  reset: '<path d="M5 12a7.500 7.500 0 1 0 2.600-5.700M5 4v4.500h4.500"/>',
  play: '<path d="M8 5.500l10.500 6.500L8 18.500z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M7.500 5.500h3v13h-3zM13.500 5.500h3v13h-3z" fill="currentColor" stroke="none"/>',
  prev: '<path d="M17.500 6v12L9 12zM6.500 6h1.800v12H6.500z" fill="currentColor" stroke="none"/>',
  next: '<path d="M6.500 6v12l8.500-6zM15.700 6h1.800v12h-1.800z" fill="currentColor" stroke="none"/>',
  check: '<circle cx="12" cy="12" r="9.200"/><path d="M8 12.300l2.800 2.800L16.200 9.500"/>',
  arrow: '<path d="M4 12h15M14 7l5 5-5 5"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  step: '<path d="M5 6v12l8-6zM15 6h2.400v12H15z" fill="currentColor" stroke="none"/>',
  hand: '<path d="M8 12V5.800a1.500 1.500 0 0 1 3 0V11V4.500a1.500 1.500 0 0 1 3 0V11V6a1.500 1.500 0 0 1 3 0v8.500c0 3.600-2.300 6-5.600 6-2.700 0-4-1.200-5.200-3.400L4 13.600c-.600-1.300 1-2.300 2-1.200z"/>',
  cw: '<path d="M6 8.500A7.500 7.500 0 1 1 4.600 13M6 4v4.500h4.500" transform="translate(24 0) scale(-1 1)"/>',
  ccw: '<path d="M6 8.500A7.500 7.500 0 1 1 4.600 13M6 4v4.500h4.500"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  left: '<path d="M19 12H5M10 7l-5 5 5 5"/>',
  up: '<path d="M12 19V5M7 10l5-5 5 5"/>',
  down: '<path d="M12 5v14M7 14l5 5 5-5"/>',
};

export function icon(name: keyof typeof ICONS | string, size = 22): SVGSVGElement {
  const el = s('svg', { viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', class: 'icon' });
  el.innerHTML = ICONS[name] ?? '';
  return el;
}
