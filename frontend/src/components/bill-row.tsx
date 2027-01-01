import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';
import type { Currency } from '@/lib/api/types';
import { Money } from './money';

/** One line of a bill, to be placed inside a `<dl>`. */
export function BillRow({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div className={cx('flex justify-between gap-4', className)}>
      <dt>{label}</dt>
      <dd className="shrink-0">{children}</dd>
    </div>
  );
}

interface TotalProps {
  total: number;
  /** A dish of the customer's own has no price until it is agreed on. */
  hasUnpriced: boolean;
  currency: Currency;
  className?: string;
}

/** The last line of every bill. A price still to be agreed is said in words, never shown as zero. */
export function TotalRow({ total, hasUnpriced, currency, className }: TotalProps) {
  const isAllUnpriced = hasUnpriced && total === 0;
  return (
    <BillRow label={hasUnpriced && !isAllUnpriced ? 'الإجمالي دون الطبق الخاص' : 'الإجمالي'} className={cx('items-baseline text-lg font-semibold', className)}>
      {isAllUnpriced ? 'نتفق عليه في الواتساب' : <Money amount={total} currency={currency} className="text-3xl" />}
    </BillRow>
  );
}
