'use client';

import { CalendarBlank, CircleNotch, ClockCounterClockwise, MapPin, Phone, Printer, WhatsappLogo } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Button, IconButton } from '@/components/ui/button';
import { ORDER_TYPES } from '@/features/checkout/order-types';
import { ago } from '@/lib/format';
import { useRead } from '../data';
import { useCan, useFormats } from '../session';
import type { OrderDetail } from '../types';
import { Loaded, RowsSkeleton } from '../ui/loaded';
import { PageTitle } from '../ui/page-title';
import { useNow } from '../ui/use-now';
import { ItemsAndBill } from './items-and-bill';
import { MoveMenu, moveOrder } from './move-menu';
import { PaymentCard } from './payment-card';
import { PrintTicket } from './print-ticket';
import { MOVE, StatusBadge } from './status';
import { Timeline } from './timeline';
import { useOrderMoves } from './use-order-moves';

export function OrderPage({ id }: { id: string }) {
  const query = useRead<OrderDetail>(`/orders/${id}`, undefined, { refetchInterval: 20_000, placeholderData: undefined });
  return (
    <Loaded query={query} skeleton={<div className="panel"><RowsSkeleton /></div>}>
      {(order) => <Order order={order} />}
    </Loaded>
  );
}

function Order({ order }: { order: OrderDetail }) {
  const moves = useOrderMoves();
  const mayMove = useCan('orders.manage');
  const now = useNow();
  const { moment } = useFormats();
  const isStopped = order.status === 'cancelled' || order.status === 'abandoned';
  const next = isStopped ? undefined : order.nextStatuses[0];

  return (
    <>
      <PageTitle
        title={`الطلب ${order.number}`}
        back={{ href: '/admin/orders', label: 'الطلبات' }}
        note={
          <span className="flex flex-wrap items-center gap-3">
            <StatusBadge status={order.status} />
            <span title={moment(order.createdAt)}>سُجّل {ago(order.createdAt, now)}</span>
          </span>
        }
      >
        <IconButton aria-label="اطبع تذكرة المطبخ" onClick={() => print()} className="max-md:hidden"><Printer size={23} /></IconButton>
        <a href={order.customerWhatsappUrl} target="_blank" rel="noopener" className="inline-flex min-h-12 items-center gap-2 rounded-2xl bg-support-soft px-5 font-semibold text-support-text transition hover:brightness-95 dark:hover:brightness-125">
          <WhatsappLogo size={22} weight="fill" />
          كلّم العميل
        </a>
        {mayMove && next && (
          <Button disabled={moves.isPending} onClick={() => void moveOrder(moves, order, next)}>
            {moves.isPending && <CircleNotch size={19} className="animate-spin" />}
            {MOVE[next]}
          </Button>
        )}
        {mayMove && <MoveMenu order={order} moves={moves} className="bg-raised" />}
      </PageTitle>

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="grid grid-cols-1 gap-5">
          <ItemsAndBill order={order} />
          <div className="max-xl:hidden"><Timeline order={order} /></div>
        </div>
        <div className="grid grid-cols-1 gap-5 md:max-xl:grid-cols-2 md:max-xl:items-start">
          <CustomerCard order={order} />
          <PaymentCard order={order} />
        </div>
        <div className="xl:hidden"><Timeline order={order} /></div>
      </div>
      <PrintTicket order={order} />
    </>
  );
}

function CustomerCard({ order }: { order: OrderDetail }) {
  const { moment } = useFormats();
  const { icon: TypeIcon, label } = ORDER_TYPES[order.type];
  const hasPin = order.latitude !== null && order.longitude !== null;
  const address = [order.zoneName, order.addressDetails, order.landmark].filter(Boolean).join('، ');
  return (
    <section aria-label="العميل والاستلام" className="panel grid gap-4 p-5 md:p-6">
      <div>
        <h2 className="text-xl">{order.customerName}</h2>
        <a href={`tel:+${order.customerPhone}`} className="mt-1 inline-flex min-h-9 items-center gap-2 font-medium text-ink-2 hover:text-ink">
          <Phone size={18} weight="bold" />
          <span dir="ltr">+{order.customerPhone}</span>
        </a>
      </div>
      <Detail icon={<TypeIcon size={20} />}>{[label, order.tableNumber && `طاولة ${order.tableNumber}`].filter(Boolean).join('، ')}</Detail>
      {order.scheduledFor && <Detail icon={<CalendarBlank size={20} />}>الموعد {moment(order.scheduledFor)}</Detail>}
      {order.type === 'delivery' && (
        <Detail icon={<MapPin size={20} />}>
          {address || 'لم يكتب عنوانًا'}
          {hasPin && (
            <a href={`https://www.google.com/maps?q=${order.latitude},${order.longitude}`} target="_blank" rel="noopener" className="link mt-0.5 block w-fit font-semibold text-secondary-text">
              موقعه على الخريطة
            </a>
          )}
        </Detail>
      )}
      {order.note && <p className="rounded-xl bg-warn-soft px-4 py-3 font-medium">«{order.note}»</p>}
      <Link href={`/admin/orders?view=history&q=${order.customerPhone}`} className="inline-flex min-h-10 items-center gap-2 border-t border-line pt-3 text-sm font-semibold text-ink-2 hover:text-ink">
        <ClockCounterClockwise size={18} weight="bold" />
        كل طلبات هذا الرقم
      </Link>
    </section>
  );
}

function Detail({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="mt-1 shrink-0 text-ink-2">{icon}</span>
      <div className="min-w-0 font-medium break-words">{children}</div>
    </div>
  );
}
