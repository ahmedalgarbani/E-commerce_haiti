import { ArrowDown, ArrowUp, Minus } from '@phosphor-icons/react/ssr';
import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';
import { days as countDays, number } from '@/lib/format';
import { changeSince } from '../charts/scale';

interface ChangeProps {
  current: number;
  previous: number;
  days: number;
  /** For figures that are better when they fall. */
  isLessBetter?: boolean;
  isShort?: boolean;
}

/** Growth against the same number of days before. The arrow carries the direction; colour only adds to it. */
export function Change({ current, previous, days, isLessBetter = false, isShort = false }: ChangeProps) {
  const change = changeSince(current, previous);
  if (change === null) return isShort ? null : <p className="text-sm text-ink-2">لا توجد فترة سابقة للمقارنة</p>;
  const isGood = change === 0 ? null : change > 0 !== isLessBetter;
  const Arrow = change === 0 ? Minus : change > 0 ? ArrowUp : ArrowDown;
  return (
    <p className="flex items-center gap-1 text-sm text-ink-2">
      <span className={cx('inline-flex items-center gap-1 font-semibold', isGood === true && 'text-good', isGood === false && 'text-bad')}>
        <Arrow size={14} weight="bold" />
        <span dir="ltr">{number(Math.abs(change))}%</span>
      </span>
      {isShort ? <span className="sr-only">{change > 0 ? 'زيادة' : 'نقص'}</span> : `عن ${countDays(days)} قبلها`}
    </p>
  );
}

export function Figure({ label, value, children }: { label: string; value: string; children?: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-ink-2">{label}</dt>
      <dd className="mt-0.5 flex flex-wrap items-baseline gap-x-2.5">
        <span className="text-2xl font-semibold">{value}</span>
        {children}
      </dd>
    </div>
  );
}
