import type { Tokens } from '@/lib/theme/theme';
import { buildPattern } from './pattern';

const SIDE = 200;

/**
 * The half-moon as a picture that stands on its own, for browser tabs and home screens.
 * `isApp` sets it on a wall with the margin phones need to cut their own shape.
 */
export function iconSvg(tokens: Tokens, { isApp }: { isApp: boolean }): string {
  const scale = isApp ? 0.72 : 1;
  const left = (SIDE - SIDE * scale) / 2;
  const top = (SIDE - (SIDE * scale) / 2) / 2;
  const panes = buildPattern('mark').flatMap((layer) => layer.panes);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIDE} ${SIDE}" width="${SIDE}" height="${SIDE}">`,
    isApp && `<rect width="${SIDE}" height="${SIDE}" fill="${tokens.street}"/>`,
    `<g transform="translate(${left} ${top}) scale(${scale})">`,
    `<path d="M0 100A100 100 0 0 1 200 100Z" fill="${tokens.gypsum}"/>`,
    ...panes.map(({ d, glass }) => `<path d="${d}" fill="${tokens[glass]}"/>`),
    '</g></svg>',
  ]
    .filter(Boolean)
    .join('');
}
