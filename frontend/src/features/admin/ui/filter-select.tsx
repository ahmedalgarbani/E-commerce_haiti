'use client';

import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}

/** A filter that says what it filters while it is off, and stands out while it is on. */
export function FilterSelect({ label, value, onChange, children }: Props) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={cx('select h-12 max-w-full rounded-2xl bg-raised ps-4 font-medium outline-none focus:ring-3 focus:ring-secondary-text', value && 'text-tone-text ring-2 ring-tone')}
    >
      <option value="">{label}</option>
      {children}
    </select>
  );
}

/** First and last day, both included. */
export function DayRange({ from, to, onChange }: { from: string; to: string; onChange: (range: { from?: string; to?: string }) => void }) {
  const input = 'h-12 min-w-0 flex-1 rounded-2xl bg-raised px-3 font-medium tabular-nums outline-none focus:ring-3 focus:ring-secondary-text';
  return (
    <div className="flex items-center gap-2 max-md:basis-full" role="group" aria-label="الفترة">
      <input type="date" aria-label="من يوم" value={from} max={to || undefined} onChange={(event) => onChange({ from: event.target.value })} className={cx(input, from && 'ring-2 ring-tone')} />
      <span className="text-ink-2">إلى</span>
      <input type="date" aria-label="إلى يوم" value={to} min={from || undefined} onChange={(event) => onChange({ to: event.target.value })} className={cx(input, to && 'ring-2 ring-tone')} />
    </div>
  );
}
