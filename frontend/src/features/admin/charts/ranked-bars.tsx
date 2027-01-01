'use client';

import { number } from '@/lib/format';

interface Props {
  rows: { name: string; value: number; detail?: string }[];
}

/** Longest first, one hue. The name carries the identity and the number sits at the tip. */
export function RankedBars({ rows }: Props) {
  const largest = Math.max(1, ...rows.map(({ value }) => value));
  return (
    <ol className="grid gap-3.5">
      {rows.map(({ name, value, detail }) => (
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- gives the keyboard the same details as the pointer
        <li key={name} className="group relative grid grid-cols-[minmax(0,38%)_minmax(0,1fr)] items-center gap-3" tabIndex={detail ? 0 : undefined}>
          <span className="truncate text-[0.9375rem] font-medium" title={name}>{name}</span>
          <span className="flex items-center gap-2">
            <span className="h-4 rounded-e-[4px] bg-tone transition group-hover:brightness-110" style={{ width: `calc((100% - 3rem) * ${value / largest})` }} />
            <span className="text-sm font-semibold tabular-nums">{number(value)}</span>
          </span>
          {detail && (
            <span className="pointer-events-none absolute end-0 bottom-full z-10 mb-1 hidden w-max rounded-xl bg-ink px-3 py-1.5 text-xs text-wall shadow-float group-hover:block group-focus-visible:block">
              {detail}
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}
