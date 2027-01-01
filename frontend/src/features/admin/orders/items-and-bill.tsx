'use client';

import { ForkKnife, PencilSimple } from '@phosphor-icons/react/ssr';
import { useState, type ReactNode } from 'react';
import { BillRow } from '@/components/bill-row';
import { Picture } from '@/components/picture';
import { Button } from '@/components/ui/button';
import { cx } from '@/lib/cx';
import { PEOPLE, plural } from '@/lib/format';
import { useCan, useFormats } from '../session';
import type { OrderDetail, OrderItem } from '../types';
import { AgreementForm } from './agreement-form';

/** What was ordered and what it costs. Whatever the chat changes is written in right here. */
export function ItemsAndBill({ order }: { order: OrderDetail }) {
  const mayChange = useCan('orders.pricing') && order.status !== 'cancelled' && order.status !== 'abandoned';
  const [wantsToEdit, setWantsToEdit] = useState(order.hasUnpricedItems);
  // The order may be cancelled while the form is open, here or by a colleague.
  const isEditing = wantsToEdit && mayChange;
  // Fresh fields for every saved state of the order, so the form never shows an old price or quantity.
  const version = JSON.stringify([order.total, order.items.map(({ id, quantity, unitPrice }) => [id, quantity, unitPrice])]);
  return (
    <section aria-label="الأصناف والحساب" className="panel p-5 md:p-7">
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 className="text-2xl">الأصناف والحساب</h2>
        {mayChange && !isEditing && (
          <Button look="outline" size="sm" onClick={() => setWantsToEdit(true)}>
            <PencilSimple size={17} weight="bold" />
            عدّل الطلب
          </Button>
        )}
      </div>
      {isEditing ? <AgreementForm key={version} order={order} onClose={() => setWantsToEdit(false)} /> : <Settled order={order} />}
    </section>
  );
}

function Settled({ order }: { order: OrderDetail }) {
  const { money } = useFormats();
  return (
    <>
      <ul className="grid gap-5">
        {order.items.map((item) => (
          <ItemRow key={item.id} item={item}>
            <span className="font-semibold">{item.unitPrice === null ? 'بلا سعر' : money(item.unitPrice * item.quantity)}</span>
            {item.quantity > 1 && item.unitPrice !== null && <span className="block text-sm text-ink-2">الواحد {money(item.unitPrice)}</span>}
          </ItemRow>
        ))}
      </ul>
      <Bill order={order} className="mt-6 border-t border-dashed border-line-strong pt-5" />
    </>
  );
}

type Billed = Pick<OrderDetail, 'subtotal' | 'appliedOffers' | 'type' | 'zoneName' | 'deliveryFee' | 'adjustment' | 'adjustmentNote' | 'hasUnpricedItems' | 'total'>;

export function Bill({ order, className }: { order: Billed; className?: string }) {
  const { money } = useFormats();
  return (
    <dl className={cx('grid gap-2.5', className)}>
      <BillRow label="الأصناف">{money(order.subtotal)}</BillRow>
      {order.appliedOffers.map(({ id, title, amount }) => (
        <BillRow key={id} label={title} className="text-good">−{money(amount)}</BillRow>
      ))}
      {order.type === 'delivery' && <BillRow label={`التوصيل${order.zoneName ? ` إلى ${order.zoneName}` : ''}`}>{money(order.deliveryFee)}</BillRow>}
      {order.adjustment !== 0 && (
        <BillRow label={order.adjustmentNote || 'حسب الاتفاق'}>{order.adjustment > 0 ? '+' : '−'}{money(Math.abs(order.adjustment))}</BillRow>
      )}
      <BillRow label={order.hasUnpricedItems ? 'الإجمالي دون الطبق الخاص' : 'الإجمالي'} className="items-baseline border-t border-line pt-3 text-lg font-semibold">
        <span className={cx('text-3xl', order.total < 0 && 'text-bad')}>{money(order.total)}</span>
      </BillRow>
    </dl>
  );
}

interface RowProps {
  item: OrderItem;
  /** The quantity is being changed beside the name, and the last cell gets its own line on a phone. */
  isEditing?: boolean;
  className?: string;
  children: ReactNode;
}

export function ItemRow({ item, isEditing, className, children }: RowProps) {
  return (
    <li className={cx('flex items-start gap-4', isEditing && 'max-sm:flex-wrap', className)}>
      <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-sunken text-ink-3">
        {item.image ? <Picture src={item.image} alt="" sizes="4rem" className="size-full object-contain" /> : <ForkKnife size={26} />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-lg font-semibold">
          {!isEditing && <span className={cx('tabular-nums', item.quantity > 1 && 'text-tone-text')}>{item.quantity}× </span>}
          {item.name}
        </p>
        {item.options.length > 0 && <p className="text-ink-2">{item.options.map(({ group, choice }) => `${group}: ${choice}`).join('، ')}</p>}
        {item.note && <p className="text-ink-2">«{item.note}»</p>}
        {item.custom && <CustomDetails item={item} />}
      </div>
      <div className={cx('shrink-0 text-end', isEditing && 'max-sm:w-full')}>{children}</div>
    </li>
  );
}

export function CustomDetails({ item }: { item: OrderItem }) {
  const { money } = useFormats();
  const { custom } = item;
  if (!custom) return null;
  return (
    <div className="mt-1 grid gap-1.5 text-ink-2">
      <ul className="flex flex-wrap gap-1.5" aria-label="المكونات">
        {custom.ingredients.map((name) => <li key={name} className="rounded-lg bg-accent-soft px-2.5 py-0.5 text-sm font-medium text-accent-text">{name}</li>)}
      </ul>
      {custom.details && <p>{custom.details}</p>}
      <p className="text-sm">
        يكفي {plural(custom.servings, PEOPLE)}
        {custom.budget !== null && `، وميزانيته ${money(custom.budget)}`}
      </p>
      {custom.image && (
        <a href={custom.image} target="_blank" rel="noopener" className="mt-1 block w-fit overflow-hidden rounded-xl">
          <Picture src={custom.image} alt="صورة أرفقها العميل" sizes="10rem" className="max-h-36 w-auto" />
        </a>
      )}
    </div>
  );
}
