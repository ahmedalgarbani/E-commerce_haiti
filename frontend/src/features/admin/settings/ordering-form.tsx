'use client';

import Link from 'next/link';
import { TextArea, TextField } from '@/components/ui/field';
import type { Settings } from '@/lib/api/types';
import { useFormats } from '../session';
import { FormSection } from '../ui/form-section';
import { NumberField } from '../ui/number-field';
import { SwitchRow } from '../ui/switch';
import { MessagePreview } from './message-preview';
import { SectionForm, useSection } from './section-form';

export function OrderingForm({ initial }: { initial: Settings['ordering'] }) {
  const { currency } = useFormats();
  const form = useSection('ordering', initial);
  const { values, errors, set, text } = form;
  const number = (name: 'minOrder' | 'abandonAfterHours') => ({
    value: values[name] as number | null,
    error: errors[name],
    // An empty field is sent as it is, and the API answers with what is missing.
    onChange: (value: number | null) => set({ [name]: value } as Partial<Settings['ordering']>),
  });
  const choice = (name: { [Name in keyof Settings['ordering']]: Settings['ordering'][Name] extends boolean ? Name : never }[keyof Settings['ordering']]) => ({
    isOn: values[name],
    onChange: (isOn: boolean) => set({ [name]: isOn }),
  });

  return (
    <SectionForm form={form} preview={<MessagePreview intro={values.messageIntro} paymentNote={values.paymentNote} />}>
      <FormSection title="استقبال الطلبات" className="grid-cols-1">
        <SwitchRow label="نستقبل الطلبات" hint="أوقفه وقت الزحمة أو عند نفاد المواد، ويبقى الموقع مفتوحًا للتصفح" {...choice('isAccepting')} />
        {!values.isAccepting && <TextField label="ما يقرؤه الزبون أثناء التوقف" maxLength={200} {...text('pausedMessage')} />}
        <SwitchRow label="نقبل الطلب خارج الدوام" hint="يُسجَّل الطلب، ويعرف الزبون أن التأكيد حين تفتحون" {...choice('acceptWhenClosed')} />
        <SwitchRow label="الزبون يختار موعدًا لاحقًا" hint="لكيك المناسبات والعزائم" {...choice('allowScheduling')} />
        <SwitchRow label="طلب طبق غير موجود في القائمة" hint="يكتب المكونات والتفاصيل، وتحدد أنت السعر" {...choice('allowCustomDish')} />
      </FormSection>

      <FormSection title="طرق الاستلام" className="grid-cols-1">
        <SwitchRow
          label="توصيل"
          hint={<>رسوم كل منطقة ومدتها في <Link href="/admin/settings/zones" className="link">مناطق التوصيل</Link></>}
          {...choice('allowDelivery')}
        />
        <SwitchRow label="استلام من المطعم" {...choice('allowPickup')} />
        <SwitchRow label="تناول في المطعم" {...choice('allowDineIn')} />
        {errors.allowPickup && <p role="alert" className="font-medium text-bad">{errors.allowPickup}</p>}
      </FormSection>

      <FormSection title="الحدود">
        <NumberField label="أقل قيمة للطلب" unit={currency.symbol} hint="صفر يعني بلا حد. ولكل منطقة توصيل حدها أيضًا." {...number('minOrder')} />
        <NumberField label="مهلة التأكيد" unit="ساعة" isWhole hint="طلب لم يؤكَّد خلالها ينتقل إلى «لم يكتمل» من نفسه" {...number('abandonAfterHours')} />
      </FormSection>

      <FormSection title="رسالة الواتساب" note="الأصناف والعنوان والإجمالي تُكتب من نفسها. هذان السطران لك.">
        <TextArea label="بعد رقم الطلب" isOptional maxLength={200} placeholder="أهلًا بك، أرسل هذه الرسالة لنؤكد طلبك" {...text('messageIntro')} />
        <TextArea label="عن الدفع" isOptional maxLength={200} {...text('paymentNote')} />
      </FormSection>
    </SectionForm>
  );
}
