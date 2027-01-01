'use client';

import { useId } from 'react';
import { halfDisc, wedge } from '@/components/qamariya/pattern';
import { cx } from '@/lib/cx';
import type { Glass } from '@/lib/theme/theme';

const WORDS = ['ما أعجبني', 'عادي', 'حلو', 'لذيذ', 'ولا أروع'];
const PANES: Glass[] = ['primary', 'secondary', 'support', 'secondary', 'primary'];
const SLICE = 180 / PANES.length;

interface Props {
  value: number;
  onChange: (value: number) => void;
}

/** Five panes of glass, right to left. The better the dish, the more of the window is lit. */
export function RatingInput({ value, onChange }: Props) {
  const name = useId();
  return (
    <fieldset className="group grid justify-items-center">
      <legend className="sr-only">تقييمك من 1 إلى 5</legend>
      {WORDS.map((word, i) => (
        <input key={word} type="radio" name={name} value={i + 1} checked={value === i + 1} onChange={() => onChange(i + 1)} aria-label={`${i + 1} من 5، ${word}`} className="sr-only" />
      ))}
      <svg viewBox="2 2 196 99" className="w-full max-w-72 rounded-t-full group-has-focus-visible:outline-3 group-has-focus-visible:outline-offset-4 group-has-focus-visible:outline-secondary-text" aria-hidden="true">
        {PANES.map((glass, i) => {
          const isLit = i < value;
          return (
            <path
              key={i}
              d={wedge(40, 96, i * SLICE + 2, (i + 1) * SLICE - 2)}
              onClick={() => onChange(i + 1)}
              className="cursor-pointer transition duration-300 hover:brightness-110"
              style={{ fill: isLit ? `var(--${glass})` : 'var(--sunken)', stroke: isLit ? 'none' : 'var(--line-strong)', strokeWidth: 1, transitionDelay: isLit ? `${i * 50}ms` : '0ms' }}
            />
          );
        })}
        <path d={halfDisc(31)} className="transition duration-500" style={{ fill: value === PANES.length ? 'var(--accent)' : 'var(--accent-soft)' }} />
      </svg>
      <p className={cx('mt-3 min-h-9 font-display text-2xl font-bold', value === 0 && 'font-semibold text-ink-3')}>{WORDS[value - 1] ?? 'أضئ القمرية'}</p>
    </fieldset>
  );
}
