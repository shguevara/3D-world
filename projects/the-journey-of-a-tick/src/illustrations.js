import {
  Info,
  Settings,
  BookOpen,
  ChartNoAxesColumn,
  Move,
  Layers,
  Maximize,
  Minimize,
  CircleCheck,
  RotateCcw,
  SkipBack,
  SkipForward,
  ChevronRight,
  ChevronLeft,
  X,
  ZoomIn,
  ZoomOut,
  Focus,
  ArrowRight,
  Check,
  RotateCw,
  ArrowUp,
  ArrowDown,
  Play,
  Pause,
  StepForward,
  Hand,
  Search,
  RefreshCw,
} from 'lucide'
const icons = {
  Info,
  Settings,
  BookOpen,
  ChartNoAxesColumn,
  Move,
  Layers,
  Maximize,
  Minimize,
  CircleCheck,
  RotateCcw,
  SkipBack,
  SkipForward,
  ChevronRight,
  ChevronLeft,
  X,
  ZoomIn,
  ZoomOut,
  Focus,
  ArrowRight,
  Check,
  RotateCw,
  ArrowUp,
  ArrowDown,
  Play,
  Pause,
  StepForward,
  Hand,
  Search,
  RefreshCw,
}
export function icon(name) {
  const fill = ['Play', 'Pause', 'SkipBack', 'SkipForward', 'StepForward'].includes(name)
  return (
    '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="' +
    (fill ? 'currentColor' : 'none') +
    '" stroke="currentColor" stroke-width="' +
    (fill ? 1 : 1.55) +
    '" stroke-linecap="round" stroke-linejoin="round">' +
    icons[name]
      .map(
        ([tag, attrs]) =>
          '<' +
          tag +
          ' ' +
          Object.entries(attrs)
            .map(([k, v]) => k + '="' + v + '"')
            .join(' ') +
          '/>'
      )
      .join('') +
    '</svg>'
  )
}
const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const circle = (r, w = 2, x = 0, y = 0) =>
  '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" stroke-width="' + w + '"/>'
const loop = (n, r, w = 1.2) =>
  '<path stroke-width="' +
  w +
  '" d="M0 0 ' +
  times(400, (i) => {
    const t = i / 399,
      a = 2 * Math.PI * n * t
    return 'L' + (r * t * Math.sin(a)).toFixed(2) + ' ' + (r * t * Math.cos(a)).toFixed(2)
  }) +
  '"/>'
const spokes = (n, r, w = 2) =>
  times(
    n,
    (i) => '<path stroke-width="' + w + '" transform="rotate(' + (i * 360) / n + ')" d="M0 0V-' + r + '"/>'
  )
const cog = (x, y, r, n, a) =>
  '<g transform="translate(' +
  x +
  ' ' +
  y +
  ') rotate(' +
  a +
  ')">' +
  circle(r, 3.5) +
  spokes(5, r, 2.8) +
  times(
    n,
    (i) => '<path stroke-width="2.15" transform="rotate(' + (360 * i) / n + ')" d="M0 -' + r + 'v-4.1"/>'
  ) +
  '<g fill="#23190f">' +
  circle(5.8, 2.5) +
  '</g>' +
  circle(2.1, 1.1) +
  '</g>'
const gold = ['#a46625', '#fed487', '#fff0bd', '#bc741e', '#ffca68']
const blue = ['#3378a3', '#7ad8ff', '#d5f3ff', '#356487', '#67cdfa']
export const links = [
  ['spring', 'Store', 'energy'],
  ['third', 'Transmit', 'motion'],
  ['fork', 'Control', 'release'],
  ['balance', 'Keep', 'time'],
]
const art = [
  circle(44, 2.6) +
    circle(41, 0.65) +
    loop(11, 36, 1.8) +
    '<path d="M0 36C-3 36-3 43-4 44M-37 20A41 41 0 0 1-2-40M-42-16A46 46 0 0 1-4-45M43-2A44 44 0 0 1 0 44" stroke-width="2.5"/>' +
    circle(5),
  cog(-5, -16, 23, 28, 10) + cog(-23, 16, 16, 21, 6) + cog(23, 15, 20, 25, 8),
  '<g transform="translate(0 -4)">' +
    circle(32, 3.4) +
    times(
      15,
      (i) => '<path transform="rotate(' + (i * 11 - 77) + ')" stroke-width="1.85" d="M0-31v-5l2-1"/>'
    ) +
    '<path d="M0-43V40M0 0L-34 11M0 0L34 11" stroke-width="3.2"/><path d="M-31 13Q0 44 31 13M-35 15l-3-9M35 15l3-9M-3-31V-39L0-44L3-39V-31M-2 29V43l2 4 2-4V29" stroke-width="2.6"/>' +
    '<g fill="#152632">' +
    circle(7, 3) +
    circle(3.5, 2, 0, -42) +
    circle(3, 1.7, 0, 41) +
    '</g><g fill="#a72250" stroke-width="1">' +
    circle(4.5, 1) +
    '<path d="M31 6l5-2 2 10-4 1zM-31 6l-5-2-2 10 4 1z"/></g></g>',
  circle(44, 3.5) +
    circle(41, 1) +
    loop(9.6, 27, 1.15) +
    spokes(6, 42, 2.6) +
    '<g fill="#102432">' +
    circle(7, 2.5) +
    circle(3, 1.5) +
    '</g><path stroke-width="1.5" d="M-37-19L-6 1M-35-22L-5-2M0 8V42M-3 7V42"/>',
]
export function diagram(suffix = '') {
  return (
    '<div class="chain">' +
    links
      .map(([id, a, b], i) => {
        const gradient = 'enamel' + suffix + i
        return (
          (i ? '<span>' + icon('ArrowRight') + '</span>' : '') +
          '<button data-part="' +
          id +
          '"><svg aria-hidden="true" viewBox="-51 -51 102 102"><defs><linearGradient id="' +
          gradient +
          '" gradientUnits="userSpaceOnUse" x1="-25" y1="-46" x2="22" y2="44">' +
          (i < 2 ? gold : blue)
            .map((c, j) => '<stop offset="' + j / 4 + '" stop-color="' + c + '"/>')
            .join('') +
          '</linearGradient></defs><g fill="none" stroke="url(#' +
          gradient +
          ')" stroke-linecap="round" stroke-linejoin="round">' +
          art[i] +
          '</g></svg>' +
          a +
          '<br>' +
          b +
          '</button>'
        )
      })
      .join('') +
    '</div>'
  )
}
export const rollerInset =
  '<svg class="roller" role="img" aria-label="Schematic cutaway through the fork horns and the ruby on the balance roller" viewBox="-62 -42 124 84"><g fill="none" stroke="#9daebb" stroke-width="4.5" id="insetFork"><path d="M0-43V-23L-12-15L-12 4M0-23L12-15V4"/></g><g id="insetRoller"><circle cx="0" cy="19" r="22" fill="#17374b" stroke="#78c6ea" stroke-width="2"/><circle cx="0" cy="19" r="6" fill="#5d93b0" stroke="#92d6ff"/><circle cx="0" cy="1" r="5" fill="#d1305c" stroke="#ffa3ab"/></g></svg>'
