import { Money } from '@/components/money';
import { cx } from '@/lib/cx';
import type { Currency } from '@/lib/api/types';

interface Props {
  final: number;
  full: number;
  currency: Currency;
  className?: string;
}

export function Price({ final, full, currency, className }: Props) {
  const isReduced = final < full;
  return (
    <span className={cx('inline-flex flex-wrap items-baseline gap-x-2.5', className)}>
      <Money amount={final} currency={currency} className={isReduced ? 'text-primary-text' : undefined} />
      {isReduced && (
        <s className="text-[0.74em] text-ink-3">
          <span className="sr-only">بدلًا من </span>
          <Money amount={full} currency={currency} />
        </s>
      )}
    </span>
  );
}
