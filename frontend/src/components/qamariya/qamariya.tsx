import { drawGlass, GLASS, TURNS } from './drawing';
import type { WindowPattern } from './pattern';

const frame = { viewBox: '0 0 200 100', className: 'qamariya', 'aria-hidden': true, focusable: false } as const;
const mark = { __html: drawGlass('mark') };

/** A half-moon of stained glass in the restaurant's own colours. Decoration only. */
export function Qamariya({ pattern, turn = 0 }: { pattern: WindowPattern; turn?: number }) {
  return (
    <svg {...frame}>
      <use href={`/glass/${pattern}-${turn % TURNS}.svg#${GLASS}`} />
    </svg>
  );
}

/** The same window with a few heavy panes, as the sign of the house. Drawn in place, so it is there from the first moment. */
export function QamariyaMark() {
  return <svg {...frame} dangerouslySetInnerHTML={mark} />;
}
