'use client';

import { CaretLeft } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ClosedWindow } from '@/components/closed-window';
import { Money } from '@/components/money';
import { ButtonLink } from '@/components/ui/button';
import { useShop } from '@/features/shop/shop-context';
import { TrayPlates } from '@/features/tray/tray-plates';
import { api, ApiError } from '@/lib/api/browser';
import type { OrderStatus, TrackedOrder } from '@/lib/api/types';
import { cx } from '@/lib/cx';
import { dateAndTime } from '@/lib/format';
import { useStored } from '@/lib/use-stored';
import { useHistory } from './history-store';
import { ReorderButton } from './reorder-button';

const LOOKS: Record<OrderStatus, string> = {
  pending: 'bg-warn-soft text-warn',
  confirmed: 'bg-info-soft text-info',
  preparing: 'bg-info-soft text-info',
  ready: 'bg-info-soft text-info',
  out_for_delivery: 'bg-info-soft text-info',
  completed: 'bg-good-soft text-good',
  cancelled: 'bg-sunken text-ink-2',
  abandoned: 'bg-sunken text-ink-2',
};

/** Orders this browser remembers, each one shown as the tray it was. */
export function MyOrders() {
  const isReady = useStored(useHistory.persist);
  const { orders: kept, forget } = useHistory();
  const [found, setFound] = useState<Record<string, TrackedOrder | 'unreachable'>>({});

  useEffect(() => {
    if (!isReady) return;
    for (const { token } of useHistory.getState().orders) {
      api<TrackedOrder>(`/orders/${token}`).then(
        (order) => setFound((current) => ({ ...current, [token]: order })),
        (error: unknown) => {
          if (error instanceof ApiError && error.status === 404) forget(token);
          else setFound((current) => ({ ...current, [token]: 'unreachable' }));
        },
      );
    }
  }, [isReady, forget]);

  if (!isReady) return <div className="min-h-[60dvh]" />;
  if (kept.length === 0) {
    return (
      <ClosedWindow heading="h2" title="ما عندك طلبات بعد" text="كل طلب تسجّله من هذا الجهاز تجده هنا، تتابعه أو تعيده بضغطة.">
        <ButtonLink href="/menu">افتح القائمة</ButtonLink>
      </ClosedWindow>
    );
  }
  return (
    <ul className="shell grid gap-x-10 gap-y-12 lg:grid-cols-2">
      {kept.map(({ token, number }) => <li key={token}><PastOrder number={number} order={found[token]} token={token} /></li>)}
    </ul>
  );
}

function PastOrder({ number, token, order }: { number: number; token: string; order: TrackedOrder | 'unreachable' | undefined }) {
  const { currency, timeZone } = useShop().general;
  if (order === undefined) return <div className="h-40 animate-pulse rounded-[2rem] bg-sunken" role="status" aria-label={`نحمّل الطلب ${number}`} />;
  if (order === 'unreachable') return <p className="rounded-[2rem] bg-sunken p-6">تعذّر تحميل الطلب رقم {number}. <Link href={`/order/${token}`} className="link">افتحه من هنا</Link></p>;
  return (
    <article className="flex items-center gap-5 sm:gap-7">
      <Link href={`/order/${token}`} tabIndex={-1} aria-hidden="true" className="w-32 shrink-0 transition duration-500 ease-soft hover:rotate-6 sm:w-44">
        <TrayPlates lines={order.items.map(({ id, kind, image, quantity }) => ({ key: id, kind, image, quantity }))} />
      </Link>
      <div className="min-w-0">
        <p className={cx('w-fit rounded-full px-3 py-0.5 text-sm font-semibold', LOOKS[order.status])}>{order.statusLabel}</p>
        <h2 className="mt-2 text-2xl">
          <Link href={`/order/${token}`} className="inline-flex items-center gap-2">
            طلب رقم {number}
            <CaretLeft size={17} weight="bold" />
          </Link>
        </h2>
        <p className="text-ink-2">{dateAndTime(order.createdAt, timeZone)}</p>
        <p className="mt-1 line-clamp-2">{order.items.map((item) => (item.quantity > 1 ? `${item.quantity}× ${item.name}` : item.name)).join('، ')}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
          {order.hasUnpricedItems && order.total === 0 ? <span className="font-medium">السعر بالاتفاق</span> : <Money amount={order.total} currency={currency} className="text-xl" />}
          <ReorderButton order={order} look="soft" size="sm" />
        </div>
      </div>
    </article>
  );
}
