/** Every picture the API stores comes in these widths; the address names the largest. */
const WIDTHS = [320, 640, 1200];

export function pictureSizes(src: string): string | undefined {
  if (!src.endsWith('/1200.webp')) return undefined;
  const folder = src.slice(0, src.lastIndexOf('/'));
  return WIDTHS.map((width) => `${folder}/${width}.webp ${width}w`).join(', ');
}

/** Pictures with a transparent background float in their window; the rest fill it. */
export const isCutout = (src: string) => src.includes('/cut-');
