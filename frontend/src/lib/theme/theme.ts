import { contrast, readableOn, toHex, toOklch, type Oklch } from './color';

export type Wall = 'plaster' | 'stone' | 'snow';
export type ThemeMode = 'light' | 'dark';

/** The colours an admin picks: four panes of glass and a wall to set them in. */
export interface Palette {
  primary: string;
  secondary: string;
  accent: string;
  support: string;
  wall: Wall;
}

export type Tokens = Record<string, string>;

const GLASS = ['primary', 'secondary', 'accent', 'support'] as const;
export type Glass = (typeof GLASS)[number];

const TEXT_CONTRAST = 4.6;
const NEAR_BLACK = '#0e0b0d';
const WHITE = '#ffffff';

const DAY_WALLS: Record<Wall, Oklch> = {
  plaster: { l: 0.966, c: 0.004, h: 95 },
  stone: { l: 0.915, c: 0.014, h: 72 },
  snow: { l: 0.993, c: 0.001, h: 250 },
};

/** At night the wall takes a breath of the main colour, so every palette gets its own darkness. */
const NIGHT_WALLS: Record<Wall, { l: number; c: number }> = {
  plaster: { l: 0.198, c: 0.016 },
  stone: { l: 0.235, c: 0.02 },
  snow: { l: 0.155, c: 0.008 },
};

/**
 * Turns four colours into every colour the site uses, for day and for night. Whatever the admin
 * picks, text keeps a contrast of at least 4.5 to 1.
 */
export function buildTokens(palette: Palette, mode: ThemeMode): Tokens {
  const isNight = mode === 'dark';
  const main = toOklch(palette.primary);
  const night = NIGHT_WALLS[palette.wall];
  const base: Oklch = isNight ? { ...night, h: main.h } : DAY_WALLS[palette.wall];
  const wall = toHex(base);
  const shade = (by: number, c = base.c) => toHex({ ...base, c, l: Math.min(1, Math.max(0, base.l + by)) });

  const raised = isNight ? shade(0.048, base.c * 1.15) : shade(0.03, base.c * 0.5);
  const sunken = isNight ? shade(-0.04) : shade(-0.032);
  const ink: Oklch = isNight ? { l: 0.95, c: 0.008, h: 85 } : { l: 0.235, c: 0.022, h: main.h };
  // The sunken surface is the hardest one to read on by day, the raised one by night.
  const hardest = isNight ? raised : sunken;

  const tokens: Tokens = {
    wall,
    raised,
    sunken,
    line: isNight ? shade(0.13, base.c * 1.2) : shade(-0.085),
    'line-strong': isNight ? shade(0.24, base.c * 1.2) : shade(-0.2),
    ink: readableOn(ink, hardest, 11),
    'ink-2': readableOn({ ...ink, l: isNight ? 0.8 : 0.44 }, hardest, 6),
    'ink-3': readableOn({ ...ink, l: isNight ? 0.66 : 0.56 }, hardest, TEXT_CONTRAST),
    gypsum: isNight ? shade(0.155, base.c * 0.7) : toHex({ l: 0.995, c: 0.002, h: 95 }),
    'gypsum-shade': isNight ? shade(0.06, base.c) : toHex({ l: 0.86, c: 0.008, h: 80 }),
    // Baked brick, for the houses along the foot of the page.
    street: isNight ? shade(0.045, base.c * 1.6) : toHex({ l: 0.33, c: 0.045, h: main.h }),
    'on-street': toHex({ l: 0.955, c: 0.008, h: 85 }),
    lamp: isNight ? toHex({ l: 0.93, c: 0.09, h: 88 }) : toHex({ l: 1, c: 0, h: 0 }),
  };

  for (const name of GLASS) Object.assign(tokens, glassTokens(name, palette[name], { isNight, hardest }));
  for (const [name, hue] of Object.entries(SIGNALS)) {
    tokens[name] = readableOn({ l: isNight ? 0.76 : 0.5, c: 0.13, h: hue }, hardest, TEXT_CONTRAST);
    tokens[`${name}-soft`] = toHex({ l: isNight ? 0.3 : 0.94, c: isNight ? 0.05 : 0.035, h: hue });
  }
  return tokens;
}

/** Meanings that must not change with the brand: good, waiting, wrong, neutral news. */
const SIGNALS = { good: 152, warn: 72, bad: 27, info: 245 };

function glassTokens(name: Glass, hex: string, { isNight, hardest }: { isNight: boolean; hardest: string }): Tokens {
  const color = toOklch(hex);
  const pane = withReadableLabel(
    isNight
      ? { ...color, l: Math.max(color.l, 0.56) + 0.03, c: color.c * 1.04 }
      : { ...color, l: Math.min(0.86, Math.max(0.3, color.l)) },
  );
  const fill = toHex(pane);
  const soft = toHex(
    isNight ? { ...color, l: 0.295, c: Math.min(color.c * 0.45, 0.075) } : { ...color, l: 0.935, c: Math.min(color.c * 0.3, 0.05) },
  );
  return {
    [name]: fill,
    [`${name}-deep`]: toHex({ ...pane, l: pane.l * (isNight ? 0.62 : 0.72) }),
    [`on-${name}`]: labelOn(fill),
    [`${name}-soft`]: soft,
    /** For words and icons drawn in this colour, on any surface or on its own soft tint. */
    [`${name}-text`]: readableOn(toOklch(readableOn(pane, hardest, TEXT_CONTRAST)), soft, TEXT_CONTRAST),
  };
}

const labelOn = (fill: string) => (contrast(WHITE, fill) >= contrast(NEAR_BLACK, fill) ? WHITE : NEAR_BLACK);

/** A few middle tones are hard on both white and black letters; lighten those slightly. */
function withReadableLabel(color: Oklch): Oklch {
  let current = color;
  while (contrast(labelOn(toHex(current)), toHex(current)) < TEXT_CONTRAST) current = { ...current, l: current.l + 0.01 };
  return current;
}

/** For the browser's own bars around the page. */
export const wallColor = (palette: Palette, mode: ThemeMode): string => buildTokens(palette, mode).wall!;

const declarations = (tokens: Tokens) => Object.entries(tokens).map(([name, value]) => `--${name}:${value}`).join(';');

export function themeCss(palette: Palette): string {
  const day = declarations(buildTokens(palette, 'light'));
  const night = declarations(buildTokens(palette, 'dark'));
  return [
    `:root{color-scheme:light;${day}}`,
    `:root[data-theme=dark]{color-scheme:dark;${night}}`,
    `@media(prefers-color-scheme:dark){:root:not([data-theme]){color-scheme:dark;${night}}}`,
  ].join('');
}
