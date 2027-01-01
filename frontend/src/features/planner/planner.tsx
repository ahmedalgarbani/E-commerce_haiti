'use client';

import { ArrowsClockwise, Minus, Plus } from '@phosphor-icons/react/ssr';
import { useMemo, useRef, useState } from 'react';
import { Money } from '@/components/money';
import { Button } from '@/components/ui/button';
import { useShop } from '@/features/shop/shop-context';
import { flyToTray } from '@/features/tray/fly';
import { defaultChoices, estimate, toLine } from '@/features/tray/tray';
import { TrayPlates } from '@/features/tray/tray-plates';
import { useTray } from '@/features/tray/tray-store';
import { cx } from '@/lib/cx';
import { PEOPLE, plural } from '@/lib/format';
import type { MenuCategory } from '@/lib/api/types';
import { MOODS, moodsFor, planTable, type Mood } from './plan';

const MAX_GUESTS = 30;

export function Planner({ categories }: { categories: MenuCategory[] }) {
  const moods = useMemo(() => moodsFor(categories), [categories]);
  return moods.length > 0 && <TableSetter categories={categories} moods={moods} />;
}

function TableSetter({ categories, moods }: { categories: MenuCategory[]; moods: Mood[] }) {
  const { currency } = useShop().general;
  const { add, open } = useTray();
  const [guests, setGuests] = useState(4);
  const [wanted, setWanted] = useState(moods[0]!);
  const mood = moods.includes(wanted) ? wanted : moods[0]!;
  const [seed, setSeed] = useState(11);
  const tray = useRef<HTMLDivElement>(null);

  const lines = useMemo(
    () => planTable(categories, { guests, mood, seed }).map(({ item, course, quantity }) => toLine(item, course, defaultChoices(item), quantity)),
    [categories, guests, mood, seed],
  );

  const takeAll = () => {
    add(...lines);
    for (const image of tray.current?.querySelectorAll('.plate img') ?? []) flyToTray(image, (image as HTMLImageElement).currentSrc);
    setTimeout(open, 900);
  };

  const step = 'grid size-14 place-items-center rounded-full bg-raised text-ink shadow-float transition active:scale-90 disabled:opacity-40';

  return (
    <section id="planner" className="shell mt-24 scroll-mt-28 md:mt-36" aria-labelledby="planner-title" data-tone="support">
      <div className="grid items-center gap-10 rounded-[2rem] bg-sunken px-5 py-10 md:px-12 lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:py-14">
        <div>
          <h2 id="planner-title" className="text-4xl md:text-5xl">محتار؟ نرتب لك سفرة</h2>
          <p className="mt-3 max-w-md text-lg text-ink-2">قل لنا كم أنتم وإيش الجو، ونجهّز لك سفرة تكفيكم بدون زيادة.</p>

          <div className="mt-8 flex items-center gap-4">
            <button type="button" className={step} aria-label="شخص أكثر" disabled={guests >= MAX_GUESTS} onClick={() => setGuests(guests + 1)}>
              <Plus size={22} weight="bold" />
            </button>
            <output className="min-w-32 text-center font-display text-3xl font-bold" aria-live="polite">{plural(guests, PEOPLE)}</output>
            <button type="button" className={step} aria-label="شخص أقل" disabled={guests <= 1} onClick={() => setGuests(guests - 1)}>
              <Minus size={22} weight="bold" />
            </button>
          </div>

          <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="نوع الجلسة">
            {moods.map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={mood === name}
                onClick={() => setWanted(name)}
                className={cx('min-h-12 rounded-2xl px-5 font-semibold transition active:scale-95', mood === name ? 'bg-tone text-on-tone' : 'bg-raised hover:text-tone-text')}
              >
                {MOODS[name].label}
              </button>
            ))}
          </div>
          <p className="mt-3 text-ink-2">{MOODS[mood].hint}</p>

          <ul className="mt-6 grid gap-x-8 border-t border-line-strong/40 pt-4 sm:grid-cols-2">
            {lines.map((line) => (
              <li key={line.key} className="flex items-baseline gap-2 py-1">
                <span className="min-w-5 font-semibold text-tone-text">{line.quantity}</span>
                {line.name}
              </li>
            ))}
          </ul>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Button size="lg" onClick={takeAll}>
              خذ السفرة كلها
              <Money amount={estimate(lines)} currency={currency} />
            </Button>
            <Button size="lg" look="ghost" onClick={() => setSeed(seed + 1)}>
              <ArrowsClockwise size={21} weight="bold" />
              غيّر الأصناف
            </Button>
          </div>
        </div>
        <div ref={tray} className="mx-auto w-full max-w-md">
          <TrayPlates key={`${mood}-${seed}`} lines={lines} className="sets-down" />
        </div>
      </div>
    </section>
  );
}
