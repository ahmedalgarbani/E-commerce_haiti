'use client';

import { useState } from 'react';
import { cx } from '@/lib/cx';
import { number } from '@/lib/format';
import { shares } from './scale';

export interface Part {
  name: string;
  value: number;
  fill: string;
  ink: string;
  detail?: string;
}

/** Below this share the percentage no longer fits inside its block. */
const ROOM_FOR_LABEL = 11;

/** One whole in parts. The blocks print their share; the list under them gives the names and the counts. */
export function SplitBar({ label, parts }: { label: string; parts: Part[] }) {
  const [active, setActive] = useState<number | null>(null);
  const percent = shares(parts.map(({ value }) => value));
  return (
    <div>
      <ul className="flex h-7 gap-0.5" aria-label={label}>
        {parts.map(({ name, value, fill, ink, detail }, i) =>
          value === 0 ? null : (
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex, jsx-a11y/no-noninteractive-element-interactions -- gives the keyboard the same details as the pointer
            <li key={name} tabIndex={0} aria-label={`${name}: ${number(value)}، ${percent[i]}%`} className="relative min-w-1.5" style={{ flexGrow: value, flexBasis: 0 }} onPointerEnter={() => setActive(i)} onPointerLeave={() => setActive(null)} onFocus={() => setActive(i)} onBlur={() => setActive(null)}>
              <span className={cx('flex h-full items-center rounded-[4px] ps-2.5 text-sm font-semibold transition-opacity', active !== null && active !== i && 'opacity-50')} style={{ background: fill, color: ink }}>
                {percent[i]! >= ROOM_FOR_LABEL && `${percent[i]}%`}
              </span>
              {active === i && (
                <span className={cx('pointer-events-none absolute bottom-full z-10 mb-2 w-max rounded-xl bg-ink px-3 py-2 text-xs text-wall shadow-float', i < parts.length / 2 ? 'start-0' : 'end-0')}>
                  <b className="block text-sm font-semibold">{number(value)}، {percent[i]}%</b>
                  {name}
                  {detail && <span className="block">{detail}</span>}
                </span>
              )}
            </li>
          ),
        )}
      </ul>
      <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3">
        {parts.map(({ name, value, fill }) => (
          <li key={name} className="flex items-center gap-2.5 text-[0.9375rem]">
            <span className="size-3 shrink-0 rounded-[4px]" style={{ background: fill }} />
            <span className="min-w-0 flex-1 truncate text-ink-2">{name}</span>
            <span className="font-semibold tabular-nums">{number(value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
