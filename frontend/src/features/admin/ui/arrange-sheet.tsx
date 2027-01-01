'use client';

import { DotsSixVertical } from '@phosphor-icons/react/ssr';
import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import { cx } from '@/lib/cx';
import { useSend } from '../data';

const ROW = 56;

export interface Thing {
  id: string;
  label: string;
}

interface Props {
  title: string;
  things: Thing[];
  isOpen: boolean;
  onClose: () => void;
  save: (ids: string[]) => Promise<unknown>;
}

/** Puts a short list in order: drag a row by its handle, or focus the handle and use the arrow keys. */
export function ArrangeSheet({ title, isOpen, onClose, ...list }: Props) {
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title={title} className="md:w-[27rem]!">
      {isOpen && <ArrangeList onClose={onClose} {...list} />}
    </Sheet>
  );
}

interface Hold {
  id: string;
  /** Where the row and the finger were when it was picked up. */
  place: number;
  y: number;
  moved: number;
}

function ArrangeList({ things, save, onClose }: Omit<Props, 'title' | 'isOpen'>) {
  const [ids, setIds] = useState(() => things.map(({ id }) => id));
  const [hold, setHold] = useState<Hold | null>(null);
  const [news, setNews] = useState('');
  const send = useSend(() => save(ids), { done: 'حُفظ الترتيب', onDone: onClose });
  const isChanged = things.some(({ id }, i) => id !== ids[i]);

  const moveTo = ({ id, label }: Thing, to: number) => {
    const place = Math.min(ids.length - 1, Math.max(0, to));
    if (place === ids.indexOf(id)) return;
    setIds(ids.filter((other) => other !== id).toSpliced(place, 0, id));
    setNews(`${label}: المكان ${place + 1} من ${ids.length}`);
  };
  const press = (event: KeyboardEvent, thing: Thing) => {
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    moveTo(thing, ids.indexOf(thing.id) + step);
  };
  const pick = (event: PointerEvent, { id }: Thing) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    setHold({ id, place: ids.indexOf(id), y: event.clientY, moved: 0 });
  };
  const drag = (event: PointerEvent, thing: Thing) => {
    if (hold?.id !== thing.id) return;
    const moved = event.clientY - hold.y;
    setHold({ ...hold, moved });
    moveTo(thing, hold.place + Math.round(moved / ROW));
  };

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-3">
        <ol className="relative" style={{ height: things.length * ROW }}>
          {things.map((thing) => {
            const isHeld = hold?.id === thing.id;
            const top = isHeld ? hold.place * ROW + hold.moved : ids.indexOf(thing.id) * ROW;
            return (
              <li
                key={thing.id}
                style={{ height: ROW, transform: `translateY(${top}px)` }}
                className={cx('absolute inset-x-0 top-0 flex items-center gap-2 rounded-xl pe-4', isHeld ? 'z-10 bg-sunken shadow-float' : 'transition-transform duration-250 ease-soft')}
              >
                <button
                  type="button"
                  aria-label={`حرّك ${thing.label}، المكان ${ids.indexOf(thing.id) + 1}. استخدم السهمين للأعلى والأسفل`}
                  onKeyDown={(event) => press(event, thing)}
                  onPointerDown={(event) => pick(event, thing)}
                  onPointerMove={(event) => drag(event, thing)}
                  onPointerUp={() => setHold(null)}
                  onPointerCancel={() => setHold(null)}
                  className="grid size-12 shrink-0 cursor-grab touch-none place-items-center rounded-xl text-ink-3 hover:text-ink active:cursor-grabbing"
                >
                  <DotsSixVertical size={24} weight="bold" />
                </button>
                <span className="truncate font-medium">{thing.label}</span>
              </li>
            );
          })}
        </ol>
      </div>
      <p className="sr-only" aria-live="polite">{news}</p>
      <div className="px-5 py-5">
        <Button onClick={() => send.mutate()} disabled={!isChanged || send.isPending} className="w-full">احفظ الترتيب</Button>
      </div>
    </>
  );
}
