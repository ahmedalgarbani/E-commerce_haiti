'use client';

import { Ticket, X } from '@phosphor-icons/react/ssr';
import { useState } from 'react';
import { BillRow, TotalRow } from '@/components/bill-row';
import { Button } from '@/components/ui/button';
import { useMoney, useShop } from '@/features/shop/shop-context';
import { estimate, type TrayLine } from '@/features/tray/tray';
import { TrayPlates } from '@/features/tray/tray-plates';
import { useTray } from '@/features/tray/tray-store';
import type { OrderType, Quote } from '@/lib/api/types';
import { cx } from '@/lib/cx';

interface Props {
  lines: TrayLine[];
  quote: Quote | null;
  type: OrderType;
  hasZone: boolean;
}

/** The bill, as the server works it out. */
export function Summary({ lines, quote, type, hasZone }: Props) {
  const { currency } = useShop().general;
  const money = useMoney();
  const open = useTray((state) => state.open);
  const delivery = quote ? quote.deliveryFee - quote.deliveryDiscount : 0;

  return (
    <div>
      <div className="mx-auto mb-5 w-44 md:w-52"><TrayPlates lines={lines} /></div>
      <ul className="grid gap-2.5">
        {lines.map((line, i) => {
          const quoted = quote?.lines[i];
          const unit = line.kind === 'product' ? (quoted?.unitPrice ?? line.unitPrice) : null;
          return (
            <li key={line.key} className="flex items-baseline justify-between gap-4">
              <span className="min-w-0">
                <span className="me-1.5 font-semibold text-tone-text">{line.quantity}×</span>
                {line.kind === 'product' ? line.name : line.title}
                {quoted?.problem && <span className="block text-sm font-medium text-bad">{quoted.problem}</span>}
              </span>
              <span className="shrink-0 text-ink-2">{unit === null ? 'يُتفق عليه' : money(unit * line.quantity)}</span>
            </li>
          );
        })}
      </ul>
      <button type="button" onClick={open} className="link mt-3 text-sm font-medium">عدّل السفرة</button>

      <CouponField quote={quote} />

      <dl className="mt-5 grid gap-2 border-t border-dashed border-line-strong pt-4">
        {quote && quote.itemDiscount + quote.orderDiscount > 0 && (
          <BillRow label={quote.appliedOffers.map((offer) => offer.title).join(' + ') || 'الخصم'} className="text-good">−{money(quote.itemDiscount + quote.orderDiscount)}</BillRow>
        )}
        {type === 'delivery' && <BillRow label="التوصيل">{!hasZone ? 'حسب المنطقة' : delivery > 0 ? money(delivery) : 'علينا'}</BillRow>}
        <TotalRow total={quote?.total ?? estimate(lines)} hasUnpriced={lines.some((line) => line.kind === 'custom')} currency={currency} />
      </dl>
    </div>
  );
}

function CouponField({ quote }: { quote: Quote | null }) {
  const { coupon, keepCoupon } = useTray();
  const [typed, setTyped] = useState('');
  const [isOpen, setIsOpen] = useState(false);

  if (coupon) {
    const answer = quote?.coupon;
    return (
      <div className={cx('mt-5 rounded-2xl px-4 py-2.5', answer?.isApplied ? 'bg-good-soft text-good' : 'bg-sunken')}>
        <p className="flex items-center gap-2 font-semibold">
          <Ticket size={20} weight="fill" />
          <span dir="ltr">{coupon}</span>
          <button type="button" aria-label="أزل الكوبون" onClick={() => keepCoupon(null)} className="ms-auto grid size-9 place-items-center rounded-full transition hover:bg-current/10">
            <X size={15} weight="bold" />
          </button>
        </p>
        {answer && !answer.isApplied && answer.message && <p className="pb-1 text-sm text-ink-2">{answer.message}</p>}
      </div>
    );
  }
  if (!isOpen) {
    return (
      <button type="button" onClick={() => setIsOpen(true)} className="mt-5 flex min-h-11 items-center gap-2 font-semibold text-tone-text">
        <Ticket size={20} weight="bold" />
        عندك كوبون؟
      </button>
    );
  }
  const apply = () => typed.trim() && keepCoupon(typed.trim().toUpperCase());
  return (
    <div className="mt-5 flex gap-2">
      <input
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return;
          event.preventDefault();
          apply();
        }}
        // The customer has just asked for this field.
        // oxlint-disable-next-line jsx-a11y/no-autofocus
        autoFocus
        dir="ltr"
        maxLength={30}
        aria-label="رمز الكوبون"
        className="h-12 min-w-0 flex-1 rounded-xl border-2 border-dashed border-line-strong bg-transparent px-4 text-center font-semibold uppercase outline-none focus:border-tone"
      />
      <Button look="soft" onClick={apply}>طبّق</Button>
    </div>
  );
}
