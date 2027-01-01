import { describe, expect, it } from 'vitest';
import { contrast, toHex, toOklch } from './color';
import { PRESETS } from './presets';
import { buildTokens, type Palette, type Wall } from './theme';

const walls: Wall[] = ['plaster', 'stone', 'snow'];
const modes = ['light', 'dark'] as const;

/** Awkward choices an admin could still make: neon, black, white, grey and near-identical colours. */
const extremes = ['#ffff00', '#00ff66', '#000000', '#ffffff', '#808080', '#ff00ff', '#0000ff', '#7f7f00', '#c0c0c0', '#663399'];
const palettes: Palette[] = [
  ...PRESETS.map(({ palette }) => palette),
  ...extremes.map((color, i) => ({
    primary: color,
    secondary: extremes[(i + 3) % extremes.length]!,
    accent: extremes[(i + 5) % extremes.length]!,
    support: extremes[(i + 7) % extremes.length]!,
  })),
].flatMap((palette) => walls.map((wall) => ({ ...palette, wall })));

describe('colour conversion', () => {
  it('survives a round trip', () => {
    for (const hex of ['#a3123f', '#1c4fa0', '#f2b01e', '#12795b', '#ffffff', '#000000']) expect(toHex(toOklch(hex))).toBe(hex);
  });

  it('measures contrast like WCAG', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 1);
    expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 1);
  });
});

describe('theme tokens', () => {
  it('keeps every text readable on every surface, whatever the admin picks', () => {
    for (const palette of palettes) {
      for (const mode of modes) {
        const t = buildTokens(palette, mode);
        for (const surface of ['wall', 'raised', 'sunken']) {
          for (const text of ['ink', 'ink-2', 'ink-3', 'primary-text', 'secondary-text', 'accent-text', 'support-text', 'good', 'warn', 'bad', 'info']) {
            expect(contrast(t[text]!, t[surface]!), `${text} on ${surface}, ${mode}, ${JSON.stringify(palette)}`).toBeGreaterThanOrEqual(4.5);
          }
        }
        expect(contrast(t['on-street']!, t.street!)).toBeGreaterThanOrEqual(7);
        for (const glass of ['primary', 'secondary', 'accent', 'support']) {
          expect(contrast(t[`on-${glass}`]!, t[glass]!), `on-${glass}, ${mode}, ${JSON.stringify(palette)}`).toBeGreaterThanOrEqual(4.5);
          expect(contrast(t[`${glass}-text`]!, t[`${glass}-soft`]!), `${glass} on soft, ${mode}`).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });

  it('gives each mode its own wall', () => {
    const [palette] = palettes as [Palette];
    expect(toOklch(buildTokens(palette, 'light').wall!).l).toBeGreaterThan(0.9);
    expect(toOklch(buildTokens(palette, 'dark').wall!).l).toBeLessThan(0.3);
  });
});
