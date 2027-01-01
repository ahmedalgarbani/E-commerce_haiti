import { BellRinging, CookingPot, ForkKnife, Handshake, Moped, Receipt } from '@phosphor-icons/react/ssr';
import type { Icon } from '@phosphor-icons/react';
import { ArchWindow } from '@/components/arch-window';
import { cx } from '@/lib/cx';
import { clock } from '@/lib/format';
import type { OrderStatus, TrackedOrder } from '@/lib/api/types';
import { patternAt, toneAt } from '@/lib/tones';
import { progressOf } from './progress';

const SIGNS: Partial<Record<OrderStatus, Icon>> = {
  pending: Receipt,
  confirmed: Handshake,
  preparing: CookingPot,
  ready: BellRinging,
  out_for_delivery: Moped,
  completed: ForkKnife,
};

/** A house with one window for each step. They open and light up as the order moves on. */
export function OrderWindows({ order, timeZone }: { order: TrackedOrder; timeZone: string }) {
  const { steps, reached } = progressOf(order);
  return (
    <ol className="flex justify-between gap-3.5 sm:gap-7 md:gap-12">
      {steps.map(({ status, label, at }, i) => {
        const Sign = SIGNS[status]!;
        const isLit = i <= reached;
        const isHere = i === reached;
        return (
          <li key={status} aria-current={isHere ? 'step' : undefined} className="max-w-36 min-w-0 flex-1 text-center">
            <div className={cx('order-window', !isLit && 'is-dark shutters-closed', isHere && reached < steps.length - 1 && 'is-here')}>
              <ArchWindow tone={toneAt(i)} pattern={patternAt(i)} picture={null} sizes="" index={i} className="aspect-[10/17]">
                <span className="grid size-full place-items-center text-on-tone">
                  <Sign weight="fill" className="size-[46%]" />
                </span>
              </ArchWindow>
            </div>
            <p className={cx('mt-4 text-sm leading-tight font-semibold sm:text-lg', isLit ? 'text-ink' : 'text-ink-3')}>{label}</p>
            {isLit && at && <p className="mt-1 text-xs text-ink-2 sm:text-sm">{clock(at, timeZone)}</p>}
          </li>
        );
      })}
    </ol>
  );
}
