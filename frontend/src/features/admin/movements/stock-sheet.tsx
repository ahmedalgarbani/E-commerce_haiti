'use client';

import { Button } from '@/components/ui/button';
import { SelectField, TextField } from '@/components/ui/field';
import { Sheet } from '@/components/ui/sheet';
import { api } from '@/lib/api/browser';
import { number } from '@/lib/format';
import { useRead } from '../data';
import type { ProductName } from '../types';
import { NumberField } from '../ui/number-field';
import { Segments } from '../ui/segments';
import { useForm } from '../ui/use-form';

type Kind = 'stock_in' | 'stock_out' | 'adjustment';

const KINDS: Record<Kind, { label: string; quantity: string; reason: string }> = {
  stock_in: { label: 'دخلت', quantity: 'كم دخل', reason: 'مثل: خبزنا دفعة جديدة' },
  stock_out: { label: 'خرجت', quantity: 'كم خرج', reason: 'مثل: تلف أو ضيافة' },
  adjustment: { label: 'جرد', quantity: 'كم الموجود فعلًا', reason: 'مثل: جرد آخر اليوم' },
};

type Counted = Pick<ProductName, 'id' | 'name' | 'stockQty'>;

interface Props {
  isOpen: boolean;
  onClose: () => void;
  /** Left out when the person still has to say which dish. */
  product?: Counted | null;
}

/** Writes one line in the movement table of a dish: what came in, what left, or what a count found. */
export function StockSheet({ isOpen, onClose, product }: Props) {
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title={product ? `كمية ${product.name}` : 'سجّل حركة كمية'} className="md:w-[28rem]!">
      {isOpen && <StockForm product={product ?? null} onClose={onClose} />}
    </Sheet>
  );
}

const balanceAfter = (kind: Kind, before: number, quantity: number) =>
  kind === 'adjustment' ? quantity : kind === 'stock_in' ? before + quantity : before - quantity;

function StockForm({ product, onClose }: { product: Counted | null; onClose: () => void }) {
  const names = useRead<ProductName[]>('/products/names', undefined, { enabled: product === null });
  const counted = names.data?.filter(({ trackStock }) => trackStock) ?? [];
  const form = useForm({
    initial: { productId: product?.id ?? '', type: 'stock_in' as Kind, quantity: null as number | null, note: '' },
    save: (values) => api('/admin/movements/products', { method: 'POST', body: values }),
    done: 'سُجّلت الحركة',
    onSaved: onClose,
  });
  const { values, errors, set } = form;
  const chosen = product ?? counted.find(({ id }) => id === values.productId);
  const after = chosen && values.quantity !== null ? balanceAfter(values.type, chosen.stockQty, values.quantity) : null;

  if (product === null && names.data && counted.length === 0) {
    return <p className="px-5 pb-8 text-ink-2">لا يوجد صنف تُعدّ كميته. افتح صنفًا وفعّل «عدّ الكمية» أولًا.</p>;
  }
  return (
    <form ref={form.ref} onSubmit={form.submit} className="grid gap-5 overflow-y-auto px-5 pt-1 pb-6">
      {!product && (
        <SelectField label="الصنف" required {...form.text('productId')}>
          <option value="" disabled>اختر الصنف</option>
          {counted.map(({ id, name, stockQty }) => <option key={id} value={id}>{name} ({number(stockQty)})</option>)}
        </SelectField>
      )}
      <Segments label="نوع الحركة" value={values.type} onChange={(type) => set({ type })} options={(Object.keys(KINDS) as Kind[]).map((value) => ({ value, label: KINDS[value].label }))} />
      <NumberField label={KINDS[values.type].quantity} unit="قطعة" isWhole value={values.quantity} onChange={(quantity) => set({ quantity })} error={errors.quantity} />
      <TextField label="السبب" isOptional maxLength={200} placeholder={KINDS[values.type].reason} {...form.text('note')} />
      {chosen && (
        <p className="flex items-baseline justify-between gap-4 rounded-2xl bg-sunken px-4 py-3">
          <span className="text-ink-2">الآن {number(chosen.stockQty)}</span>
          {after !== null && <span className={after < 0 ? 'font-semibold text-bad' : 'font-semibold'}>{after < 0 ? 'أكثر من الموجود' : `بعدها ${number(after)}`}</span>}
        </p>
      )}
      <Button type="submit" disabled={form.isSaving || !chosen || values.quantity === null || (after !== null && after < 0)}>سجّل الحركة</Button>
    </form>
  );
}
