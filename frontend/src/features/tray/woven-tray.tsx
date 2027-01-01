import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';

const STRAW = 'color-mix(in oklab, var(--accent) 34%, var(--raised))';

/** [radius, thickness, colour, dashes]: the coloured palm-leaf rings of a Yemeni basket tray. */
const RINGS: [number, number, string, string?][] = [
  [94, 6, 'var(--primary)'],
  [84, 9, 'var(--secondary)', '11.7 5.9'],
  [75, 3, 'var(--primary)', '4 3'],
  [64, 10, 'var(--support)', '8.4 8.4'],
  [54, 3, 'var(--accent)'],
  [44, 9, 'var(--primary)', '6.9 11.5'],
  [34, 3, 'var(--secondary)', '3.5 2.5'],
  [22, 10, 'var(--accent)', '7.7 3.9'],
  [9, 8, 'var(--primary)', '4.7 2.3'],
];

export function WovenTray({ className, children }: { className?: string; children?: ReactNode }) {
  return (
    <div className={cx('relative aspect-square', className)}>
      <svg viewBox="0 0 200 200" className="size-full drop-shadow-[0_16px_18px_rgb(20_10_12/0.35)]" aria-hidden="true">
        <circle cx="100" cy="100" r="98" fill={STRAW} />
        {RINGS.map(([r, width, color, dashes]) => (
          <circle key={r} cx="100" cy="100" r={r} fill="none" stroke={color} strokeWidth={width} strokeDasharray={dashes} />
        ))}
        {/* The ribs the leaves are wound around */}
        <circle cx="100" cy="100" r="49" fill="none" stroke="#000" strokeOpacity=".13" strokeWidth="98" strokeDasharray=".5 2.066" />
        {[88.5, 79, 69.5, 59, 49, 39, 28.500, 15].map((r) => (
          <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="#000" strokeOpacity=".16" strokeWidth=".7" />
        ))}
        <circle cx="100" cy="100" r="97.5" fill="none" stroke="#000" strokeOpacity=".25" />
      </svg>
      {children}
    </div>
  );
}
