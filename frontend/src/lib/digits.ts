/** Arabic and Persian digits are what many phone keyboards type. */
export const latinDigits = (text: string) =>
  text
    .replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0));

/** Reads a typed number: «١٢٫٥» is 12.5, «1,500» is 1500. Nothing readable gives null. */
export function parseNumber(text: string): number | null {
  const plain = latinDigits(text).replace(/\u066B/g, '.').replace(/[,\u066C\s]/g, '');
  return /^-?(\d+\.?\d*|\.\d+)$/.test(plain) ? Number(plain) : null;
}
