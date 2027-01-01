/** Colour maths in OKLCH, where equal steps of lightness look equal to the eye. */

export interface Oklch {
  /** 0 (black) to 1 (white) */
  l: number;
  /** Colourfulness, roughly 0 to 0.37 */
  c: number;
  /** Degrees */
  h: number;
}

type Triple = [number, number, number];

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

function hexToLinear(hex: string): Triple {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255].map((channel) => {
    const s = channel / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as Triple;
}

function linearToHex(rgb: Triple): string {
  return `#${rgb
    .map((channel) => {
      const v = clamp(channel);
      const s = v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
      return Math.round(s * 255).toString(16).padStart(2, '0');
    })
    .join('')}`;
}

function toLinear({ l, c, h }: Oklch): Triple {
  const angle = (h * Math.PI) / 180;
  const a = c * Math.cos(angle);
  const b = c * Math.sin(angle);
  const long = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const medium = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const short = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short,
    -1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short,
    -0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short,
  ];
}

export function toOklch(hex: string): Oklch {
  const [r, g, b] = hexToLinear(hex);
  const long = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const medium = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const short = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const l = 0.2104542553 * long + 0.793617785 * medium - 0.0040720468 * short;
  const a = 1.9779984951 * long - 2.428592205 * medium + 0.4505937099 * short;
  const bb = 0.0259040371 * long + 0.7827717662 * medium - 0.808675766 * short;
  return { l, c: Math.hypot(a, bb), h: ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360 };
}

/** Keeps lightness and hue, and gives up colourfulness only as far as a screen demands. */
export function toHex(color: Oklch): string {
  const fits = (c: number) => toLinear({ ...color, c }).every((v) => v >= -0.0001 && v <= 1.0001);
  if (fits(color.c)) return linearToHex(toLinear(color));
  let low = 0;
  let high = color.c;
  for (let step = 0; step < 14; step += 1) {
    const middle = (low + high) / 2;
    if (fits(middle)) low = middle;
    else high = middle;
  }
  return linearToHex(toLinear({ ...color, c: low }));
}

function luminance(hex: string): number {
  const [r, g, b] = hexToLinear(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio, 1 to 21. */
export function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].toSorted((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

/** Moves a colour away from its background, one small step at a time, until it can be read on it. */
export function readableOn(color: Oklch, background: string, ratio: number): string {
  const step = luminance(background) > 0.18 ? -0.01 : 0.01;
  let current = { ...color };
  while (contrast(toHex(current), background) < ratio && current.l > 0 && current.l < 1) {
    current = { ...current, l: clamp(current.l + step) };
  }
  return toHex(current);
}
