'use client';

import { ArrowUUpRight, DotsThreeVertical } from '@phosphor-icons/react/ssr';
import type { OrderStatus } from '@/lib/api/types';
import { cx } from '@/lib/cx';
import type { OrderBase } from '../types';
import { PopupMenu } from '../ui/popup-menu';
import { askReason } from '../ui/reason-sheet';
import { MOVE, STATUS } from './status';
import type { useOrderMoves } from './use-order-moves';

type Moves = ReturnType<typeof useOrderMoves>;

const WHY_CANCELLED = ['العميل ألغى الطلب', 'لم نتفق على الدفع', 'صنف غير متوفر', 'خارج مناطق التوصيل', 'طلب مكرر'];

/** Moves the order, asking why first when it is being cancelled. */
export async function moveOrder(moves: Moves, { id, number, status }: OrderBase, to: OrderStatus): Promise<void> {
  const note = to === 'cancelled' ? await askReason({ title: `إلغاء الطلب ${number}`, reasons: WHY_CANCELLED, action: 'ألغِ الطلب' }) : '';
  if (note !== null) moves.mutate({ id, number, from: status, to, note });
}

/** Every step the order may take besides the usual next one. */
export function MoveMenu({ order, moves, className }: { order: OrderBase; moves: Moves; className?: string }) {
  const [, ...others] = order.nextStatuses;
  const options = order.status === 'cancelled' || order.status === 'abandoned' ? order.nextStatuses : others;
  if (options.length === 0 && !order.previousStatus) return null;
  return (
    <PopupMenu label={`خطوات أخرى للطلب ${order.number}`} trigger={<DotsThreeVertical size={22} weight="bold" />} triggerClassName={className}>
      {options.map((status) => {
        const Icon = STATUS[status].icon;
        return (
          <button key={status} type="button" onClick={() => void moveOrder(moves, order, status)} className={cx('popup-item', status === 'cancelled' && 'text-bad')}>
            <Icon size={20} />
            {MOVE[status]}
          </button>
        );
      })}
      {order.previousStatus && (
        <button type="button" onClick={() => void moveOrder(moves, order, order.previousStatus!)} className="popup-item border-t border-line">
          <ArrowUUpRight size={20} />
          أعده إلى «{STATUS[order.previousStatus].label}»
        </button>
      )}
    </PopupMenu>
  );
}
