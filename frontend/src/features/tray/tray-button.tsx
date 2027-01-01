'use client';

import { useEffect, useRef } from 'react';
import { Picture } from '@/components/picture';
import { useMoney } from '@/features/shop/shop-context';
import { cx } from '@/lib/cx';
import { ITEMS, plural } from '@/lib/format';
import { estimate, pieces } from './tray';
import { useTray } from './tray-store';
import { WovenTray } from './woven-tray';

/** Nods when something lands on it. */
function useNod() {
  const ref = useRef<HTMLSpanElement>(null);
  const additions = useTray((state) => state.additions);
  useEffect(() => {
    if (additions === 0 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    ref.current?.animate({ transform: ['none', 'scale(1.28) rotate(18deg)', 'scale(.94) rotate(-6deg)', 'none'] }, { duration: 520, delay: 560, easing: 'ease-out' });
  }, [additions]);
  return ref;
}

export function TrayButton() {
  const { lines, open } = useTray();
  const money = useMoney();
  const nod = useNod();
  const count = pieces(lines);
  return (
    <button
      type="button"
      onClick={open}
      aria-label={count > 0 ? `سفرتك: ${plural(count, ITEMS)}` : 'سفرتك فارغة'}
      className="hidden min-h-12 items-center gap-3 rounded-full bg-raised ps-1.5 pe-5 shadow-float transition hover:-translate-y-0.5 md:flex"
    >
      <span ref={nod} data-tray-target className="relative block w-10">
        <WovenTray />
        {lines.slice(0, 1).map((line) => line.image && <Picture key={line.key} src={line.image} alt="" sizes="3rem" className="absolute inset-0 m-auto w-7 object-contain" />)}
      </span>
      <span className="font-semibold">{count > 0 ? money(estimate(lines)) : 'سفرتك'}</span>
      {count > 0 && <span className="grid size-6 place-items-center rounded-full bg-tone text-sm font-semibold text-on-tone">{count}</span>}
    </button>
  );
}

/** The raised middle button of the phone bar. */
export function TrayTab() {
  const { lines, open } = useTray();
  const nod = useNod();
  const count = pieces(lines);
  return (
    <button type="button" onClick={open} aria-label={count > 0 ? `سفرتك: ${plural(count, ITEMS)}` : 'سفرتك فارغة'} className="relative -mt-7 grid justify-items-center gap-0.5 text-xs font-semibold">
      <span ref={nod} data-tray-target className="relative block w-15 rounded-full bg-raised p-1">
        <WovenTray />
        <span className={cx('absolute -end-0.5 -top-0.5 grid size-6 place-items-center rounded-full bg-tone text-on-tone transition', count === 0 && 'scale-0')}>{count}</span>
      </span>
      سفرتك
    </button>
  );
}
