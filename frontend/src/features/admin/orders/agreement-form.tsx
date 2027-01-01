'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/field';
import { Stepper } from '@/components/ui/stepper';
import { api } from '@/lib/api/browser';
import { cx } from '@/lib/cx';
import { useFormats } from '../session';
import type { Bill as BillFigures, OrderDetail } from '../types';
import { NumberField } from '../ui/number-field';
import { Segments } from '../ui/segments';
import { useForm } from '../ui/use-form';
import { useSettled } from '../ui/use-settled';
import { Bill, ItemRow } from './items-and-bill';

interface Values {
  /** Zero takes the item off the order. */
  quantities: Record<string, number>;
  customPrices: Record<string, number | null>;
  deliveryFee: number | null;
  direction: 'less' | 'more';
  amount: number | null;
  adjustmentNote: string;
}

const valuesOf = ({ items, deliveryFee, adjustment, adjustmentNote }: OrderDetail): Values => ({
  quantities: Object.fromEntries(items.map(({ id, quantity }) => [id, quantity])),
  customPrices: Object.fromEntries(items.filter(({ kind }) => kind === 'custom').map(({ id, unitPrice }) => [id, unitPrice])),
  deliveryFee,
  direction: adjustment > 0 ? 'more' : 'less',
  amount: adjustment === 0 ? null : Math.abs(adjustment),
  adjustmentNote,
});

/** Only the quantities touched here are sent, so a colleague's change to another item survives. */
const agreementOf = ({ items }: OrderDetail, { quantities, customPrices, deliveryFee, direction, amount, adjustmentNote }: Values) => ({
  quantities: items.filter(({ id, quantity }) => quantities[id] !== quantity).map(({ id }) => ({ itemId: id, quantity: quantities[id] })),
  customPrices: Object.entries(customPrices).map(([itemId, unitPrice]) => ({ itemId, unitPrice })),
  deliveryFee: deliveryFee ?? 0,
  adjustment: (direction === 'less' ? -1 : 1) * (amount ?? 0) || 0,
  adjustmentNote,
});

/** What the chat settled on: quantities, the price of a custom dish, the delivery fee and any difference. */
export function AgreementForm({ order, onClose }: { order: OrderDetail; onClose: () => void }) {
  const { money, currency } = useFormats();
  const form = useForm({
    initial: valuesOf(order),
    save: (values) => api(`/admin/orders/${order.id}/pricing`, { method: 'PATCH', body: agreementOf(order, values) }),
    done: 'حُفظ التعديل',
    onSaved: onClose,
  });
  const { values, set } = form;
  const settled = useSettled(values);
  // The rules of offers live in the API alone, so it is asked what the order will cost.
  const preview = useQuery({
    queryKey: [`/orders/${order.id}/preview`, settled],
    queryFn: ({ signal }) => api<BillFigures>(`/admin/orders/${order.id}/pricing/preview`, { method: 'POST', body: agreementOf(order, settled), signal }),
    placeholderData: keepPreviousData,
    enabled: form.isDirty,
  });
  const bill = form.isDirty ? (preview.data ?? order) : order;
  const isCounting = form.isDirty && (settled !== values || preview.isFetching);
  const isEmpty = Object.values(values.quantities).every((quantity) => quantity === 0);

  return (
    <form ref={form.ref} onSubmit={form.submit}>
      <ul className="grid gap-6">
        {order.items.map((item) => {
          const quantity = values.quantities[item.id] ?? item.quantity;
          return (
            <ItemRow key={item.id} item={item} isEditing className={cx('transition-opacity', quantity === 0 && 'opacity-60')}>
              <div className="flex items-end justify-between gap-4">
                <Stepper
                  label={`كمية ${item.name}`}
                  value={quantity}
                  min={0}
                  canRemove={quantity === 1}
                  onChange={(next) => set({ quantities: { ...values.quantities, [item.id]: next } })}
                />
                {quantity > 0 && item.kind === 'custom' ? (
                  <NumberField
                    label={quantity > 1 ? 'سعر الواحد' : 'سعر الطبق'}
                    unit={currency.symbol}
                    value={values.customPrices[item.id] ?? null}
                    onChange={(price) => set({ customPrices: { ...values.customPrices, [item.id]: price } })}
                    className="min-w-0 flex-1 text-start sm:w-40 sm:flex-none"
                  />
                ) : (
                  <span className={cx('grid min-h-12 items-center font-semibold sm:w-40', quantity === 0 && 'text-bad')}>
                    {quantity === 0 ? 'يُحذف' : money((item.unitPrice ?? 0) * quantity)}
                  </span>
                )}
              </div>
            </ItemRow>
          );
        })}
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

      <Bill order={{ ...order, ...bill, adjustmentNote: values.adjustmentNote }} className={cx('mt-6 border-t border-dashed border-line-strong pt-5 transition-opacity', isCounting && 'opacity-60')} />
      {isEmpty && <p className="mt-4 font-medium text-bad">أبقِ صنفًا واحدًا على الأقل، أو ألغِ الطلب.</p>}
      {preview.isError && <p className="mt-4 text-ink-2">تعذر حساب الإجمالي الآن، وسيظهر بعد الحفظ.</p>}

      <div className="mt-5 flex justify-end gap-2.5">
        <Button look="outline" onClick={onClose}>تراجع</Button>
        <Button type="submit" disabled={form.isSaving || isEmpty || bill.total < 0}>احفظ التعديل</Button>
      </div>
    </form>
  );
}
