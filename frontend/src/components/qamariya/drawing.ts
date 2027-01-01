import { buildPattern, type PatternName } from './pattern';

/** Width of the gypsum between the panes. */
const TRACERY: Record<PatternName, number> = { bloom: 1.7, dahlia: 1.8, peacock: 1.8, sunburst: 1.8, mark: 2 };

/** Glasses come in four colours, so the fifth turn is the first again. */
export const TURNS = 4;

/** The name of the group a page draws from. */
export const GLASS = 'glass';

/**
 * One window as a picture file. Its colours stay variables: the page that hangs it says what they are,
 * so a single file follows every palette and both the day and the night.
 */
export function drawWindow(pattern: PatternName, turn: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100"><g id="${GLASS}">${drawGlass(pattern, turn)}</g></svg>`;
}

/** The inside of the picture, for a window drawn right in the page. */
export function drawGlass(pattern: PatternName, turn = 0): string {
  const tracery = TRACERY[pattern];
  const layers = buildPattern(pattern, turn).flatMap(({ panes, outline }) => [
    `<path d="${outline}" fill="var(--lamp)"/>`,
    ...panes.map(({ d, glass, strength }) => `<path d="${d}" fill="var(--${glass})" fill-opacity="${strength}"/>`),
    pattern === 'mark' ? '' : `<path d="${outline}" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="${tracery}" transform="translate(.5 .8)"/>`,
    `<path d="${outline}" fill="none" stroke="var(--gypsum)" stroke-width="${tracery}" stroke-linejoin="round"/>`,
  ]);
  return `<path d="M0 100A100 100 0 0 1 200 100Z" fill="var(--gypsum)"/>${layers.join('')}`;
}
