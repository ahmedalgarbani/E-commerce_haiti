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

export function formatMoney(amount: number, currency: Currency): string {
  const number = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: currency.decimals,
  }).format(amount);
  return `${number} ${currency.symbol}`;
}
