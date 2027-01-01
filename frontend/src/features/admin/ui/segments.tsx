'use client';

import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';

interface Props<Value extends string> {
  label: string;
  value: Value;
  options: { value: Value; label: ReactNode; count?: number }[];
  onChange: (value: Value) => void;
  className?: string;
}

/** One choice out of a few, all in view. Scrolls sideways when a phone cannot hold them. */
export function Segments<Value extends string>({ label, value, options, onChange, className }: Props<Value>) {
  return (
    <div role="group" aria-label={label} className={cx('no-scrollbar flex max-w-full gap-1 overflow-x-auto rounded-2xl bg-sunken p-1', className)}>
      {options.map((option) => {
        const isChosen = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isChosen}
            onClick={() => onChange(option.value)}
            className={cx(
              'flex min-h-10 flex-1 shrink-0 items-center justify-center gap-2 rounded-xl px-4 text-[0.9375rem] font-semibold whitespace-nowrap transition',
              isChosen ? 'bg-raised text-ink shadow-[0_1px_3px_rgb(20_10_12/0.16)]' : 'text-ink-2 hover:text-ink',
            )}
          >
            {option.label}
            {option.count !== undefined && option.count > 0 && (
              <span className={cx('min-w-6 rounded-full px-1.5 text-center text-xs leading-6 tabular-nums', isChosen ? 'bg-tone text-on-tone' : 'bg-raised')}>{option.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
