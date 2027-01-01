'use client';

import { useState, type KeyboardEvent } from 'react';
import { cx } from '@/lib/cx';
import { axisFor, compact, labelledPlaces } from './scale';

export interface Column {
  key: string;
  value: number;
  /** Under the axis; short. */
  tick: string;
  /** In the tooltip; as long as it needs to be. */
  name: string;
  detail?: string;
}

interface Props {
  label: string;
  columns: Column[];
  format: (value: number) => string;
  /** How many labels fit under the axis on a wide screen. */
  ticks?: number;
  className?: string;
}

/** Columns over time, oldest on the right as Arabic is read. One hue, because there is one thing to measure. */
export function Columns({ label, columns, format, ticks = 7, className = 'h-56' }: Props) {
  const [active, setActive] = useState<number | null>(null);
  const marks = axisFor(Math.max(...columns.map(({ value }) => value)));
  const top = marks.at(-1)!;
  const labelled = labelledPlaces(columns.length, ticks);
  const labelledOnPhone = labelledPlaces(columns.length, Math.min(ticks, 4));
  const shown = active === null ? null : columns[active];

  const move = (event: KeyboardEvent) => {
    const step = { ArrowLeft: 1, ArrowRight: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    setActive((current) => Math.min(columns.length - 1, Math.max(0, (current ?? columns.length - 1) + step)));
  };

  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 text-xs text-ink-2">
      <div className={cx('relative tabular-nums', className)} aria-hidden="true">
        {/* The widest mark holds the column open; the rest hang from their gridlines. */}
        <span className="invisible block h-0 overflow-hidden">{marks.map((mark) => <span key={mark} className="block">{compact(mark, top)}</span>)}</span>
        {marks.map((mark) => (
          <span key={mark} className="absolute end-0 translate-y-1/2 whitespace-nowrap" style={{ bottom: `${(mark / top) * 100}%` }}>{compact(mark, top)}</span>
        ))}
      </div>

      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- arrow keys walk through the columns */}
      <div
        className={cx('relative rounded-sm outline-offset-4', className)}
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- same reason
        tabIndex={0}
        role="group"
        aria-label={`${label}. تنقّل بين الأعمدة بالسهمين`}
        onKeyDown={move}
        onFocus={() => setActive((current) => current ?? columns.length - 1)}
        onBlur={() => setActive(null)}
        onPointerLeave={() => setActive(null)}
      >
        {marks.map((mark) => (
          <span key={mark} className={cx('absolute inset-x-0 h-px', mark === 0 ? 'bg-line-strong' : 'bg-line')} style={{ bottom: `${(mark / top) * 100}%` }} />
        ))}
        <div className="absolute inset-0 flex">
          {columns.map(({ key, value }, i) => (
            <div key={key} className="flex flex-1 items-end justify-center" onPointerEnter={() => setActive(i)} onPointerDown={() => setActive(i)}>
              <span
                className={cx('w-[66%] max-w-6 min-w-[2px] rounded-t-[4px] bg-tone transition-opacity duration-150', active !== null && active !== i && 'opacity-45')}
                style={{ height: `${(value / top) * 100}%`, minHeight: value > 0 ? 2 : 0 }}
              />
            </div>
          ))}
        </div>
        {shown && (
          <div
            role="status"
            className="pointer-events-none absolute z-10 w-max max-w-56 translate-x-1/2 rounded-xl bg-ink px-3 py-2 text-center text-wall shadow-float"
            style={{
              right: `clamp(4.5rem, ${((active! + 0.5) / columns.length) * 100}%, calc(100% - 4.5rem))`,
              bottom: `calc(${(shown.value / top) * 100}% + 8px)`,
            }}
          >
            <p className="text-sm font-semibold">{format(shown.value)}</p>
            <p className="opacity-85">{shown.name}</p>
            {shown.detail && <p className="opacity-85">{shown.detail}</p>}
          </div>
        )}
      </div>

      <div className="relative col-start-2 mt-2 h-5" aria-hidden="true">
        {columns.map(({ key, tick }, i) =>
          labelled.has(i) || labelledOnPhone.has(i) ? (
            <span
              key={key}
              className={cx('absolute translate-x-1/2 whitespace-nowrap', !labelledOnPhone.has(i) && 'max-sm:hidden', !labelled.has(i) && 'sm:hidden')}
              style={{ right: `${((i + 0.5) / columns.length) * 100}%` }}
            >
              {tick}
            </span>
          ) : null,
        )}
      </div>
    </div>
  );
}
