'use client';

import { ForkKnife, PencilSimple } from '@phosphor-icons/react/ssr';
import { useState, type ReactNode } from 'react';
import { BillRow } from '@/components/bill-row';
import { Picture } from '@/components/picture';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/field';
import { api } from '@/lib/api/browser';
import { cx } from '@/lib/cx';
import { PEOPLE, plural } from '@/lib/format';
import { useCan, useFormats } from '../session';
import type { OrderDetail, OrderItem } from '../types';
import { NumberField } from '../ui/number-field';
import { Segments } from '../ui/segments';
import { useForm } from '../ui/use-form';
import { totalAfter } from './bill';

/** What was ordered and what it costs. Prices agreed on WhatsApp are written in right here. */
export function ItemsAndBill({ order }: { order: OrderDetail }) {
  const mayPrice = useCan('orders.pricing') && order.status !== 'cancelled' && order.status !== 'abandoned';
  const [isEditing, setIsEditing] = useState(order.hasUnpricedItems && mayPrice);
  return (
    <section aria-label="الأصناف والحساب" className="panel p-5 md:p-7">
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 className="text-2xl">الأصناف والحساب</h2>
        {mayPrice && !isEditing && (
          <Button look="outline" size="sm" onClick={() => setIsEditing(true)}>
            <PencilSimple size={17} weight="bold" />
            عدّل السعر
          </Button>
        )}
      </div>
      {/* Fresh fields for every saved state of the order, so the form never shows an old price. */}
      {isEditing ? <PriceForm key={`${order.total}-${order.hasUnpricedItems}`} order={order} onClose={() => setIsEditing(false)} /> : <Settled order={order} />}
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
      <Bill order={order} />
    </>
  );
}

function Bill({ order }: { order: OrderDetail }) {
  const { money } = useFormats();
  return (
    <dl className="mt-6 grid gap-2.5 border-t border-dashed border-line-strong pt-5">
      <BillRow label="الأصناف">{money(order.subtotal)}</BillRow>
      {order.appliedOffers.map(({ id, title, amount }) => (
        <BillRow key={id} label={title} className="text-good">−{money(amount)}</BillRow>
      ))}
      {order.type === 'delivery' && <BillRow label={`التوصيل${order.zoneName ? ` إلى ${order.zoneName}` : ''}`}>{money(order.deliveryFee)}</BillRow>}
      {order.adjustment !== 0 && (
        <BillRow label={order.adjustmentNote || 'حسب الاتفاق'}>{order.adjustment > 0 ? '+' : '−'}{money(Math.abs(order.adjustment))}</BillRow>
      )}
      <BillRow label={order.hasUnpricedItems ? 'الإجمالي دون الطبق الخاص' : 'الإجمالي'} className="items-baseline border-t border-line pt-3 text-lg font-semibold">
        <span className="text-3xl">{money(order.total)}</span>
      </BillRow>
    </dl>
  );
}

function ItemRow({ item, isWide, children }: { item: OrderItem; /** Gives the last cell its own line on a phone. */ isWide?: boolean; children: ReactNode }) {
  return (
    <li className={cx('flex items-start gap-4', isWide && 'max-sm:flex-wrap')}>
      <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-sunken text-ink-3">
        {item.image ? <Picture src={item.image} alt="" sizes="4rem" className="size-full object-contain" /> : <ForkKnife size={26} />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-lg font-semibold">
          <span className={cx('tabular-nums', item.quantity > 1 && 'text-tone-text')}>{item.quantity}× </span>
          {item.name}
        </p>
        {item.options.length > 0 && <p className="text-ink-2">{item.options.map(({ group, choice }) => `${group}: ${choice}`).join('، ')}</p>}
        {item.note && <p className="text-ink-2">«{item.note}»</p>}
        {item.custom && <CustomDetails item={item} />}
      </div>
      <div className={cx('shrink-0 text-end', isWide && 'max-sm:w-full')}>{children}</div>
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

function PriceForm({ order, onClose }: { order: OrderDetail; onClose: () => void }) {
  const { money, currency } = useFormats();
  const form = useForm({
    initial: {
      deliveryFee: order.deliveryFee as number | null,
      direction: order.adjustment > 0 ? 'more' : 'less',
      amount: (order.adjustment === 0 ? null : Math.abs(order.adjustment)) as number | null,
      adjustmentNote: order.adjustmentNote,
      customPrices: Object.fromEntries(order.items.filter(({ kind }) => kind === 'custom').map(({ id, unitPrice }) => [id, unitPrice])),
    },
    save: ({ deliveryFee, direction, amount, adjustmentNote, customPrices }) =>
      api(`/admin/orders/${order.id}/pricing`, {
        method: 'PATCH',
        body: {
          deliveryFee: deliveryFee ?? 0,
          adjustment: (direction === 'less' ? -1 : 1) * (amount ?? 0) || 0,
          adjustmentNote,
          customPrices: Object.entries(customPrices).map(([itemId, unitPrice]) => ({ itemId, unitPrice })),
        },
      }),
    done: 'حُفظ السعر',
    onSaved: onClose,
  });
  const { values, set } = form;
  const total = totalAfter(order, {
    deliveryFee: values.deliveryFee ?? 0,
    adjustment: (values.direction === 'less' ? -1 : 1) * (values.amount ?? 0),
    customPrices: values.customPrices,
  });

  return (
    <form ref={form.ref} onSubmit={form.submit}>
      <ul className="grid gap-5">
        {order.items.map((item) => (
          <ItemRow key={item.id} item={item} isWide={item.kind === 'custom'}>
            {item.kind === 'custom' ? (
              <NumberField
                label={item.quantity > 1 ? 'سعر الواحد' : 'سعر الطبق'}
                unit={currency.symbol}
                value={values.customPrices[item.id] ?? null}
                onChange={(price) => set({ customPrices: { ...values.customPrices, [item.id]: price } })}
                className="text-start sm:w-44"
              />
            ) : (
              <span className="font-semibold">{money((item.unitPrice ?? 0) * item.quantity)}</span>
            )}
          </ItemRow>
        ))}
      </ul>

      <div className="mt-6 grid items-start gap-5 border-t border-dashed border-line-strong pt-5 sm:grid-cols-2">
        {order.type === 'delivery' && (
          <NumberField
            label="أجرة التوصيل"
            unit={currency.symbol}
            value={values.deliveryFee}
            onChange={(deliveryFee) => set({ deliveryFee })}
            error={form.errors.deliveryFee}
            hint={order.deliveryDiscount > 0 ? 'تغييرها يلغي عرض التوصيل عن هذا الطلب' : undefined}
          />
        )}
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-end gap-2">
          <Segments label="نوع الاتفاق" value={values.direction} onChange={(direction) => set({ direction })} options={[{ value: 'less', label: 'خصم' }, { value: 'more', label: 'زيادة' }]} />
          <NumberField label="اتفقتم على" unit={currency.symbol} value={values.amount} onChange={(amount) => set({ amount })} error={form.errors.adjustment} placeholder="0" />
        </div>
        <TextField label="سبب الفرق" isOptional placeholder="مثل: خصم عميل دائم" maxLength={200} wrapperClassName="sm:col-span-2" {...form.text('adjustmentNote')} />
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
        <p className="text-lg font-semibold">
          الإجمالي الجديد
          <span className={cx('ms-3 text-3xl', total < 0 && 'text-bad')}>{money(total)}</span>
        </p>
        <div className="flex gap-2.5">
          <Button look="outline" onClick={onClose}>تراجع</Button>
          <Button type="submit" disabled={form.isSaving || total < 0}>احفظ السعر</Button>
        </div>
      </div>
    </form>
  );
}
