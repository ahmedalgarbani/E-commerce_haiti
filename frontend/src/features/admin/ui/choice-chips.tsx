'use client';

import { Check } from '@phosphor-icons/react/ssr';
import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';

interface Props<Value extends string | number> {
  label: string;
  hint?: ReactNode;
  error?: string;
  options: { value: Value; label: string }[];
  value: Value[];
  onChange: (value: Value[]) => void;
}

/** Several out of a few, all in view: weekdays, categories. Keeps the order of the options. */
export function ChoiceChips<Value extends string | number>({ label, hint, error, options, value, onChange }: Props<Value>) {
  const toggle = (picked: Value) => onChange(options.map((option) => option.value).filter((one) => (one === picked ? !value.includes(one) : value.includes(one))));
  return (
    <div role="group" aria-label={label}>
      <p className="mb-2 text-sm font-semibold">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const isOn = value.includes(option.value);
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={isOn}
              onClick={() => toggle(option.value)}
              className={cx('inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 font-medium transition', isOn ? 'bg-tone text-on-tone' : 'bg-sunken hover:bg-line')}
            >
              {isOn && <Check size={15} weight="bold" />}
              {option.label}
            </button>
          );
        })}
      </div>
      {(error ?? hint) && <p className={cx('mt-2 text-sm', error ? 'font-medium text-bad' : 'text-ink-2')}>{error ?? hint}</p>}
    </div>
  );
}
