'use client';

import Link from 'next/link';
import type { Settings } from '@/lib/api/types';
import { FormSection } from '../ui/form-section';
import { SwitchRow } from '../ui/switch';
import { SectionForm, useSection } from './section-form';

export function ReviewsForm({ initial }: { initial: Settings['reviews'] }) {
  const form = useSection('reviews', initial);
  const { values, set } = form;
  return (
    <SectionForm form={form}>
      <FormSection title="تقييمات الأصناف" note="التقييم هو الشيء الوحيد الذي يحتاج فيه الزبون إلى حساب." className="grid-cols-1">
        <SwitchRow label="الزبائن يكتبون التقييمات" hint="إيقافها يخفي التقييمات من الموقع، ولا يحذف منها شيئًا" isOn={values.isEnabled} onChange={(isEnabled) => set({ isEnabled })} />
        <SwitchRow
          label="تظهر فورًا بلا مراجعة"
          hint={values.autoPublish ? 'ويمكنك إخفاء ما لا يليق بعد ظهوره' : <>الآن ينتظر كل تقييم موافقتك في <Link href="/admin/reviews" className="link">شاشة التقييمات</Link></>}
          isOn={values.autoPublish}
          onChange={(autoPublish) => set({ autoPublish })}
          disabled={!values.isEnabled}
        />
      </FormSection>
    </SectionForm>
  );
}
