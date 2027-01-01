'use client';

import { TextField } from '@/components/ui/field';
import { Sheet } from '@/components/ui/sheet';
import { api } from '@/lib/api/browser';
import type { Zone } from '@/lib/api/types';
import { useFormats } from '../session';
import { NumberField } from '../ui/number-field';
import { SheetForm } from '../ui/sheet-form';
import { SwitchRow } from '../ui/switch';
import { useForm } from '../ui/use-form';

interface Props {
  isOpen: boolean;
  /** Null adds a new one. */
  zone: Zone | null;
  onClose: () => void;
}

export function ZoneSheet({ isOpen, zone, onClose }: Props) {
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title={zone ? zone.name : 'منطقة جديدة'} place="side">
      {isOpen && <ZoneForm zone={zone} onClose={onClose} />}
    </Sheet>
  );
}

interface ZoneValues {
  name: string;
  fee: number | null;
  minOrder: number | null;
  etaMinutes: number | null;
  isActive: boolean;
}

function ZoneForm({ zone, onClose }: Omit<Props, 'isOpen'>) {
  const { currency } = useFormats();
  const form = useForm<ZoneValues>({
    initial: { name: zone?.name ?? '', fee: zone?.fee ?? null, minOrder: zone?.minOrder || null, etaMinutes: zone?.etaMinutes ?? 45, isActive: zone?.isActive ?? true },
    save: (values) => api(zone ? `/admin/zones/${zone.id}` : '/admin/zones', { method: zone ? 'PUT' : 'POST', body: { ...values, minOrder: values.minOrder ?? 0 } }),
    done: zone ? 'حُفظت المنطقة' : 'أُضيفت المنطقة',
    onSaved: onClose,
  });
  const { values, errors, set, text } = form;
  return (
    <SheetForm form={form} action={zone ? 'احفظ' : 'أضف المنطقة'}>
      <TextField label="اسم المنطقة" maxLength={60} placeholder="مثل: حدة" {...text('name')} />
      <NumberField label="رسوم التوصيل" unit={currency.symbol} hint="صفر يعني توصيلًا مجانيًا" value={values.fee} onChange={(fee) => set({ fee })} error={errors.fee} />
      <NumberField label="أقل قيمة للطلب" isOptional unit={currency.symbol} hint="للمناطق البعيدة التي لا تستحق مشوارًا لطلب صغير" value={values.minOrder} onChange={(minOrder) => set({ minOrder })} error={errors.minOrder} />
      <NumberField label="مدة التوصيل" unit="دقيقة" isWhole value={values.etaMinutes} onChange={(etaMinutes) => set({ etaMinutes })} error={errors.etaMinutes} />
      <SwitchRow label="نوصل إليها الآن" hint="أوقفها مؤقتًا بدل حذفها" isOn={values.isActive} onChange={(isActive) => set({ isActive })} />
    </SheetForm>
  );
}
