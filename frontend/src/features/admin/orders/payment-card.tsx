'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { api } from '@/lib/api/browser';
import { cx } from '@/lib/cx';
import type { PaymentStatus } from '@/lib/api/types';
import { useCan, useFormats } from '../session';
import type { OrderDetail } from '../types';
import { askFirst } from '../ui/confirm';
import { NumberField } from '../ui/number-field';
import { useForm } from '../ui/use-form';
import { PaymentBadge } from './payment';

const USUAL_METHODS = ['نقدًا عند التسليم', 'تحويل بنكي', 'محفظة إلكترونية', 'حوالة صرافة'];

/** The money itself changes hands outside the system; this is where it gets written down. */
export function PaymentCard({ order }: { order: OrderDetail }) {
  const { money } = useFormats();
  const mayRecord = useCan('orders.pricing');
  const [isOpen, setIsOpen] = useState(false);
  // The total may change after it was paid, when something is added to the order or taken off it.
  const left = order.total - order.paidAmount;
  const isSettling = order.paidAmount > 0 && order.paymentStatus !== 'refunded';
  return (
    <section aria-label="الدفع" className="panel p-5 md:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl">الدفع</h2>
        <PaymentBadge status={order.paymentStatus} />
      </div>
      <dl className="mt-3 grid gap-1.5">
        {order.paidAmount > 0 && <Line label="استلمنا">{money(order.paidAmount)}</Line>}
        {isSettling && left > 0 && <Line label="باقي">{money(left)}</Line>}
        {isSettling && left < 0 && <Line label="نُعيد للعميل">{money(-left)}</Line>}
        {order.paymentMethod && <Line label="الطريقة">{order.paymentMethod}</Line>}
      </dl>
      {order.paymentStatus === 'unpaid' && !isOpen && <p className="mt-2 text-ink-2">اتفق مع العميل في الواتساب، وسجّل المبلغ هنا حين يصلك.</p>}
      {mayRecord && !isOpen && (
        <Button look={order.paymentStatus === 'paid' ? 'outline' : 'solid'} size="sm" onClick={() => setIsOpen(true)} className="mt-4 w-full">
          {order.paymentStatus === 'unpaid' ? 'سجّل الدفع' : 'عدّل الدفع'}
        </Button>
      )}
      {isOpen && <PaymentForm order={order} onClose={() => setIsOpen(false)} />}
    </section>
  );
}

function Line({ label, children }: { label: string; children: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-ink-2">{label}</dt>
      <dd className="font-semibold">{children}</dd>
    </div>
  );
}

function PaymentForm({ order, onClose }: { order: OrderDetail; onClose: () => void }) {
  const { money, currency } = useFormats();
  const form = useForm({
    initial: { amount: (order.paidAmount || order.total) as number | null, method: order.paymentMethod },
    save: ({ amount, method }) => record(amount ?? 0, method),
    done: 'سُجّل الدفع',
    onSaved: onClose,
  });
  const { amount, method } = form.values;

  function record(paidAmount: number, paidBy: string, status?: PaymentStatus) {
    const reached: PaymentStatus = paidAmount <= 0 ? 'unpaid' : paidAmount < order.total ? 'partial' : 'paid';
    return api(`/admin/orders/${order.id}/payment`, { method: 'POST', body: { status: status ?? reached, method: paidBy, paidAmount, note: '' } });
  }
  const refund = async () => {
    const isSure = await askFirst({ title: 'أعدت المبلغ للعميل؟', text: `يُسجَّل أن ${money(order.paidAmount)} رجعت إلى ${order.customerName}.`, action: 'نعم، أعدته' });
    if (isSure) form.submitAs(() => record(0, method, 'refunded'));
  };

  return (
    <form ref={form.ref} onSubmit={form.submit} className="mt-4 grid gap-4">
      <NumberField
        label="المبلغ الذي استلمته"
        unit={currency.symbol}
        value={amount}
        onChange={(next) => form.set({ amount: next })}
        error={form.errors.paidAmount}
        hint={amount !== null && amount > 0 && amount < order.total ? `يبقى ${money(order.total - amount)}` : undefined}
      />
      <Field label="كيف دفع" error={form.errors.method}>
        {(props) => (
          <>
            <input {...props} value={method} maxLength={60} onChange={(event) => form.set({ method: event.target.value })} placeholder="اختر أو اكتب" className={cx(props.className, 'h-12')} />
            <span className="mt-2 flex flex-wrap gap-1.5">
              {USUAL_METHODS.map((usual) => (
                <button key={usual} type="button" aria-pressed={method === usual} onClick={() => form.set({ method: usual })} className={cx('min-h-9 rounded-full px-3 text-sm font-medium transition', method === usual ? 'bg-tone text-on-tone' : 'bg-sunken hover:bg-line')}>
                  {usual}
                </button>
              ))}
            </span>
          </>
        )}
      </Field>
      <div className="grid grid-cols-2 gap-2.5">
        <Button type="submit" size="sm" disabled={form.isSaving}>احفظ</Button>
        <Button look="outline" size="sm" onClick={onClose}>تراجع</Button>
      </div>
      {order.paidAmount > 0 && <button type="button" onClick={() => void refund()} className="link min-h-10 justify-self-start text-sm font-semibold text-bad">أعدت المبلغ للعميل</button>}
    </form>
  );
}
