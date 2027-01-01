'use client';

import { Minus, Plus, Trash } from '@phosphor-icons/react/ssr';
import { cx } from '@/lib/cx';
import { number } from '@/lib/format';

interface Props {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  label: string;
  /** Shows a bin instead of a minus at the last piece. */
  canRemove?: boolean;
  size?: 'sm' | 'md';
}

export function Stepper({ value, onChange, min = 1, max = 99, label, canRemove = false, size = 'md' }: Props) {
  const isLast = canRemove && value <= 1;
  const button = cx('grid place-items-center rounded-full text-ink transition hover:bg-wall active:scale-90 disabled:opacity-35', size === 'sm' ? 'size-9' : 'size-11');
  return (
    <div className="inline-flex items-center rounded-full bg-sunken p-0.5" role="group" aria-label={label}>
      <button type="button" className={button} aria-label="زيادة" disabled={value >= max} onClick={() => onChange(value + 1)}>
        <Plus size={18} weight="bold" />
      </button>
      <output className="min-w-8 text-center font-display text-lg font-semibold tabular-nums" aria-live="polite">
        {number(value)}
      </output>
      <button type="button" className={button} aria-label={isLast ? 'إزالة' : 'إنقاص'} disabled={!canRemove && value <= min} onClick={() => onChange(value - 1)}>
        {isLast ? <Trash size={18} weight="bold" className="text-bad" /> : <Minus size={18} weight="bold" />}
      </button>
    </div>
  );
}
