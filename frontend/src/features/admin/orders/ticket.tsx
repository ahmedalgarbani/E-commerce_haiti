'use client';

import { CalendarBlank, ChatCircleSlash, CircleNotch, Clock, NotePencil, WhatsappLogo } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { Button, ButtonLink } from '@/components/ui/button';
import { ORDER_TYPES } from '@/features/checkout/order-types';
import { cx } from '@/lib/cx';
import { ago, ITEMS, plural } from '@/lib/format';
import { useCan, useFormats } from '../session';
import type { OrderRow } from '../types';
import { MoveMenu, moveOrder } from './move-menu';
import { MOVE } from './status';
import { urgencyOf, type Urgency } from './urgency';
import type { useOrderMoves } from './use-order-moves';

const LINES = 4;
const AGE: Record<Urgency, string> = { calm: 'text-ink-2', soon: 'text-warn', late: 'text-bad' };

interface Props {
  order: OrderRow;
  now: number;
  moves: ReturnType<typeof useOrderMoves>;
}

/** An order the way the kitchen knows it: a slip of paper on the rail, with one big button for the next step. */
export function Ticket({ order, now, moves }: Props) {
  const { money, moment } = useFormats();
  const mayMove = useCan('orders.manage');
  const mayPrice = useCan('orders.pricing');
  const { icon: TypeIcon, label: type } = ORDER_TYPES[order.type];
  const urgency = urgencyOf(order, now);
  const place = order.type === 'delivery' ? order.zoneName : order.type === 'dine_in' && order.tableNumber ? `طاولة ${order.tableNumber}` : null;
  const next = order.nextStatuses[0];
  const isMoving = moves.isPending && moves.variables.id === order.id;
  const notes = [order.note, ...order.items.map((item) => item.note)].filter(Boolean);

  return (
    <article aria-label={`الطلب ${order.number}`} className={cx('ticket-hang transition-opacity', isMoving && 'opacity-60')}>
      <div className="ticket relative">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/admin/orders/${order.id}`} className="text-2xl leading-tight font-semibold tabular-nums after:absolute after:inset-0 after:content-['']">{order.number}</Link>
          <span className={cx('flex items-center gap-1 pt-1 text-sm font-semibold', AGE[urgency])}>
            {order.scheduledFor ? <CalendarBlank size={16} weight="bold" /> : <Clock size={16} weight="bold" />}
            {order.scheduledFor ? moment(order.scheduledFor) : ago(order.createdAt, now)}
          </span>
        </div>
        <p className="truncate font-medium">{order.customerName}</p>
        <p className="flex items-center gap-1.5 text-sm text-ink-2">
          <TypeIcon size={17} className="shrink-0" />
          <span className="truncate">{[type, place].filter(Boolean).join('، ')}</span>
        </p>

        <div className="ticket-tear my-3" />
        <ul className="grid gap-1 text-[0.9375rem]">
          {order.items.slice(0, LINES).map((item) => (
            <li key={item.id} className="flex gap-2">
              <span className="w-6 shrink-0 font-semibold tabular-nums">{item.quantity}×</span>
              <span className="min-w-0">
                {item.name}
                {item.kind === 'custom' && <span className="ms-1.5 rounded bg-accent-soft px-1.5 text-xs font-semibold text-accent-text">خاص</span>}
              </span>
            </li>
          ))}
        </ul>
        {order.items.length > LINES && <p className="mt-1 text-sm text-ink-2">و{plural(order.items.length - LINES, ITEMS)} غيرها</p>}
        {notes.length > 0 && (
          <p className="mt-2 flex gap-1.5 text-sm text-ink-2">
            <NotePencil size={16} className="mt-1 shrink-0" />
            <span className="line-clamp-2">{notes.join('، ')}</span>
          </p>
        )}

        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="font-semibold">{order.hasUnpricedItems ? 'ينتظر السعر' : money(order.total)}</span>
          {order.paymentStatus === 'paid' && <span className="text-sm font-semibold text-good">مدفوع</span>}
          {order.paymentStatus === 'partial' && <span className="text-sm font-semibold text-warn">مدفوع جزء منه</span>}
        </div>
        {order.status === 'pending' && !order.whatsappOpenedAt && (
          <p className="mt-1 flex items-center gap-1.5 text-sm text-warn">
            <ChatCircleSlash size={17} className="shrink-0" />
            ما فتح الواتساب
          </p>
        )}

        <div className="relative z-1 -mx-1 mt-3 flex items-center gap-1">
          {order.hasUnpricedItems && mayPrice ? (
            <ButtonLink href={`/admin/orders/${order.id}`} size="sm" className="min-w-0 flex-1">سعّر الطبق</ButtonLink>
          ) : (
            mayMove && next && (
              <Button size="sm" disabled={isMoving} onClick={() => void moveOrder(moves, order, next)} className="min-w-0 flex-1 px-2!">
                {isMoving && <CircleNotch size={17} className="animate-spin" />}
                {MOVE[next]}
              </Button>
            )
          )}
          <a href={order.customerWhatsappUrl} target="_blank" rel="noopener" aria-label={`كلّم ${order.customerName} في الواتساب`} className="grid size-10 shrink-0 place-items-center rounded-full text-support-text transition hover:bg-support-soft">
            <WhatsappLogo size={23} weight="fill" />
          </a>
          {mayMove && <MoveMenu order={order} moves={moves} className="size-10! -ms-1" />}
        </div>
      </div>
    </article>
  );
}
