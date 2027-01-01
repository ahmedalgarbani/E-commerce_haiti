export interface Currency {
  code: string;
  symbol: string;
  /** Digits after the point; the Yemeni riyal uses none. */
  decimals: number;
}

export function roundMoney(amount: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round((amount + Number.EPSILON) * factor) / factor;
}

/** Whole amounts stay short and a fraction is written in full: 12 and 12.50. */
export function formatMoney(amount: number, { symbol, decimals }: Currency): string {
  const minimumFractionDigits = Number.isInteger(roundMoney(amount, decimals)) ? 0 : decimals;
  return `${new Intl.NumberFormat('en-US', { minimumFractionDigits, maximumFractionDigits: decimals }).format(amount)} ${symbol}`;
}
