import type { Glass } from '@/lib/theme/theme';

/**
 * Draws the half-moon windows of Sana'a as geometry. Everything is measured from the middle of the
 * window's base, in a box 200 wide and 100 high; angles run from 0 (right) to 180 (left).
 */

export const WINDOW_PATTERNS = ['bloom', 'dahlia', 'peacock', 'sunburst'] as const;
export type WindowPattern = (typeof WINDOW_PATTERNS)[number];
/** `mark` is the sign of the house: few, heavy panes, readable at the size of a letter. */
export type PatternName = WindowPattern | 'mark';

interface Cell {
  d: string;
  glass: Glass;
  /** Hand-blown panes are never quite the same strength. */
  strength: number;
}

export interface Layer {
  panes: Cell[];
  outline: string;
}

const CENTER = 100;
const round = (value: number) => Math.round(value * 100) / 100;

function at(radius: number, degrees: number): string {
  const angle = (degrees * Math.PI) / 180;
  return `${round(CENTER + radius * Math.cos(angle))} ${round(CENTER - radius * Math.sin(angle))}`;
}

const STRENGTHS = [0.96, 0.84, 1, 0.9, 0.8, 0.98, 0.86];
const strengthOf = (index: number) => STRENGTHS[(index * 5 + 2) % STRENGTHS.length]!;

/** A pointed petal standing on the inner ring. */
function petal(inner: number, outer: number, from: number, to: number): string {
  const middle = (from + to) / 2;
  const gap = (to - from) * 0.1;
  const reach = outer - inner;
  const near = inner + reach * 0.5;
  const far = inner + reach * 0.82;
  return [
    `M${at(inner, from + gap)}`,
    `C${at(near, from)} ${at(far, from + (middle - from) * 0.42)} ${at(outer, middle)}`,
    `C${at(far, to - (to - middle) * 0.42)} ${at(near, to)} ${at(inner, to - gap)}`,
    `A${inner} ${inner} 0 0 1 ${at(inner, from + gap)}Z`,
  ].join('');
}

/** A round-topped cell, like a small arch. */
function arch(inner: number, outer: number, from: number, to: number, gap = 0): string {
  const shoulder = outer - ((outer * (to - from - gap * 2) * Math.PI) / 180 / 2) * 0.85;
  const width = round((shoulder * (to - from - gap * 2) * Math.PI) / 180 / 2);
  return `M${at(inner, from + gap)}L${at(shoulder, from + gap)}A${width} ${width} 0 0 0 ${at(shoulder, to - gap)}L${at(inner, to - gap)}A${inner} ${inner} 0 0 1 ${at(inner, from + gap)}Z`;
}

/** A slice of a ring, between two angles counted from the right. */
export const wedge = (inner: number, outer: number, from: number, to: number) =>
  `M${at(inner, from)}L${at(outer, from)}A${outer} ${outer} 0 0 0 ${at(outer, to)}L${at(inner, to)}A${inner} ${inner} 0 0 1 ${at(inner, from)}Z`;

const kite = (...corners: [radius: number, degrees: number][]) => `M${corners.map(([r, a]) => at(r, a)).join('L')}Z`;

export const halfDisc = (radius: number) => `M${at(radius, 0)}A${radius} ${radius} 0 0 0 ${at(radius, 180)}Z`;

function disc(radius: number, degrees: number, size: number): string {
  const [x, y] = at(radius, degrees).split(' ').map(Number) as [number, number];
  return `M${round(x - size)} ${y}a${size} ${size} 0 1 0 ${size * 2} 0a${size} ${size} 0 1 0 ${-size * 2} 0Z`;
}

/** Calls `draw` for each of `count` equal slices of the half circle. */
function around(count: number, draw: (from: number, to: number, index: number) => Cell | Cell[]): Cell[] {
  const step = 180 / count;
  return Array.from({ length: count }, (_, i) => draw(i * step, (i + 1) * step, i)).flat();
}

/** Calls `draw` at each line between two neighbouring slices. */
const between = (count: number, draw: (degrees: number, index: number) => Cell): Cell[] =>
  Array.from({ length: count - 1 }, (_, i) => draw(((i + 1) * 180) / count, i));

const pick = (glasses: readonly Glass[], index: number) => glasses[index % glasses.length]!;
const layer = (panes: Cell[]): Layer => ({ panes, outline: panes.map((pane) => pane.d).join('') });

const builders: Record<PatternName, (order: readonly Glass[]) => Layer[]> = {
  bloom: ([a, b, c, d]) => [
    layer([
      ...around(17, (from, to, i) => ({ d: arch(82, 97, from, to, 0.9), glass: pick([b!, c!, b!, d!], i), strength: strengthOf(i) })),
      ...around(9, (from, to, i) => ({ d: petal(45, 80, from, to), glass: pick([a!, d!], i), strength: strengthOf(i + 3) })),
      ...around(9, (from, to, i) => ({ d: petal(50, 66, from + 5, to - 5), glass: c!, strength: strengthOf(i) })),
      ...between(9, (angle, i) => ({ d: disc(73, angle, 4), glass: pick([c!, b!], i), strength: 1 })),
      ...around(5, (from, to, i) => ({ d: petal(20, 43, from, to), glass: pick([b!, a!], i), strength: strengthOf(i + 1) })),
      ...between(5, (angle) => ({ d: disc(37.5, angle, 3.4), glass: d!, strength: 1 })),
      { d: halfDisc(17), glass: c!, strength: 1 },
    ]),
  ],

  /** A lattice of kites that grow toward the rim. */
  dahlia: (order) => {
    const radii = [13, 24, 37, 52, 69, 87];
    const slices = 9;
    const step = 180 / slices;
    const panes: Cell[] = [{ d: halfDisc(13), glass: order[2]!, strength: 1 }];
    for (let ring = 0; ring < radii.length - 1; ring += 1) {
      const isOffset = ring % 2 === 1;
      const [inner, middle] = [radii[ring]!, radii[ring + 1]!];
      const outer = radii[ring + 2] ?? 97;
      for (let i = 0; i < slices + (isOffset ? 1 : 0); i += 1) {
        const center = isOffset ? i * step : (i + 0.5) * step;
        const from = Math.max(0, center - step / 2);
        const to = Math.min(180, center + step / 2);
        const glass = pick([order[0]!, order[2]!, order[1]!, order[3]!, order[0]!], ring);
        panes.push({ d: kite([inner, center], [middle, from], [outer, center], [middle, to]), glass, strength: strengthOf(ring * 3 + i) });
      }
    }
    const rim = Array.from({ length: slices }, (_, i): Cell => {
      const center = i * step;
      const [from, to] = [center, center + step];
      const middle = center + step / 2;
      return { d: `M${at(87, from)}L${at(97, from)}A97 97 0 0 0 ${at(97, to)}L${at(87, to)}L${at(97, middle)}Z`, glass: order[1]!, strength: strengthOf(i) };
    });
    return [layer([...panes, ...rim])];
  },

  /** Overlapping scales, outer rows first, each with an eye. */
  peacock: (order) =>
    [97, 81, 65, 49, 33].map((outer, row) => {
      const count = 11 - row * 2;
      const step = 180 / count;
      const isOffset = row % 2 === 1;
      const panes = Array.from({ length: count + (isOffset ? 1 : 0) }, (_, i): Cell[] => {
        const center = isOffset ? i * step : (i + 0.5) * step;
        const from = Math.max(0, center - step / 2);
        const to = Math.min(180, center + step / 2);
        const isWhole = to - from > step * 0.9;
        const scale: Cell = { d: isWhole ? arch(8, outer, from, to) : wedge(8, outer - 9, from, to), glass: pick(order, row + (i % 2) * 2), strength: strengthOf(row * 4 + i) };
        const eye: Cell = { d: disc(outer - step * outer * 0.0078, center, Math.max(2, step * outer * 0.0031)), glass: pick(order, row + 2 + (i % 2)), strength: 1 };
        return isWhole ? [scale, eye] : [scale];
      }).flat();
      return layer(panes);
    }).concat(layer([{ d: halfDisc(16), glass: order[2]!, strength: 1 }])),

  sunburst: ([a, b, c, d]) => [
    layer([
      ...around(12, (from, to, i) => ({ d: wedge(76, 97, from, to), glass: pick([a!, c!], i), strength: strengthOf(i) })),
      ...around(12, (from, to, i) => ({ d: petal(33, 74, from, to), glass: pick([b!, b!, d!], i), strength: strengthOf(i + 2) })),
      ...between(12, (angle, i) => ({ d: kite([52, angle], [73.5, angle - 5], [73.5, angle + 5]), glass: c!, strength: strengthOf(i) })),
      ...around(6, (from, to, i) => ({ d: petal(13, 31, from, to), glass: pick([a!, c!], i), strength: 1 })),
      { d: halfDisc(10), glass: d!, strength: 1 },
    ]),
  ],

  mark: ([a, b, c, d]) => [
    layer([
      ...around(5, (from, to, i) => ({ d: wedge(42, 92, from + 2.5, to - 2.5), glass: pick([a!, b!, d!, b!, a!], i), strength: 1 })),
      { d: halfDisc(32), glass: c!, strength: 1 },
    ]),
  ],
};

const DEFAULT_ORDER: readonly Glass[] = ['primary', 'secondary', 'accent', 'support'];

/** `turn` shifts which glass goes where, so neighbours never match. */
export function buildPattern(name: PatternName, turn = 0): Layer[] {
  const order = DEFAULT_ORDER.map((_, i) => pick(DEFAULT_ORDER, i + turn));
  return builders[name](order);
}
