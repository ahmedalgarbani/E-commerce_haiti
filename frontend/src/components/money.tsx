import { cx } from '@/lib/cx';
import { number } from '@/lib/format';
import type { Currency } from '@/lib/api/types';

interface Props {
  amount: number;
  currency: Currency;
  className?: string;
}

/** A price set for reading: the figure in the display face, the currency small beside it. */
export function Money({ amount, currency, className }: Props) {
  return (
    <span className={cx('whitespace-nowrap', className)}>
      <span className="font-display font-semibold">{number(amount, currency.decimals)}</span>
      <span className="ms-[0.3em] font-sans text-[0.68em] font-medium">{currency.symbol}</span>
    </span>
  );
}
