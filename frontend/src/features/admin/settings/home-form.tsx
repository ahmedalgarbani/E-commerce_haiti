'use client';

import { useState } from 'react';
import { SelectField, TextArea, TextField } from '@/components/ui/field';
import type { Settings } from '@/lib/api/types';
import { FormSection } from '../ui/form-section';
import { SwitchRow } from '../ui/switch';
import { LinkField } from './link-field';
import { SectionForm, useSection } from './section-form';
import { SitePreview } from './site-preview';

const PAGES: [path: string, name: string][] = [
  ['', 'بلا رابط'],
  ['/menu', 'القائمة'],
  ['/offers', 'العروض'],
  ['/events', 'الفعاليات'],
  ['/custom', 'اطلب طبقك الخاص'],
  ['/about', 'عن المطعم'],
];
const ELSEWHERE = 'elsewhere';

const PARTS = [
  { name: 'showOffers', label: 'عروض هذه الأيام', hint: 'تظهر حين يكون هناك عرض سارٍ' },
  { name: 'showPopular', label: 'ننصحك بهذي', hint: 'الأكثر طلبًا هذا الشهر، ثم الأصناف المميّزة' },
  { name: 'showPlanner', label: 'رتّب عزومتك', hint: 'يقترح سفرة كاملة بحسب عدد الضيوف' },
  { name: 'showEvents', label: 'ليالينا القادمة', hint: 'تظهر حين تكون هناك فعالية قريبة' },
  { name: 'showReviews', label: 'قالوا بعد ما أكلوا', hint: 'من تقييمات الخمس نجوم المنشورة' },
] as const;

export function HomeForm({ initial }: { initial: Settings['home'] }) {
  const form = useSection('home', initial);
  const { values, errors, set, text } = form;
  const [saved, setSaved] = useState(initial);
  const [isElsewhere, setIsElsewhere] = useState(() => !PAGES.some(([path]) => path === initial.announcementLink));
  if (!form.isDirty && saved !== values) setSaved(values);

  return (
    <SectionForm form={form} preview={<SitePreview stamp={JSON.stringify(saved)} note="تتحدث المعاينة بعد الحفظ." />}>
      <FormSection title="أول ما يراه الزبون" className="grid-cols-1">
        <TextField label="العنوان الكبير" maxLength={60} {...text('title')} />
        <TextArea label="النص تحته" isOptional rows={2} maxLength={200} {...text('subtitle')} />
      </FormSection>

      <FormSection title="شريط الإعلان" note="سطر ملوّن أعلى كل صفحة. اتركه فارغًا ليختفي.">
        <TextField label="النص" isOptional maxLength={140} placeholder="التوصيل مجاني إلى حدة هذا الأسبوع" wrapperClassName="sm:col-span-2" {...text('announcement')} />
        <SelectField
          label="عند الضغط عليه يفتح"
          value={isElsewhere ? ELSEWHERE : values.announcementLink}
          onChange={({ target }) => {
            setIsElsewhere(target.value === ELSEWHERE);
            set({ announcementLink: target.value === ELSEWHERE ? '' : target.value });
          }}
        >
          {PAGES.map(([path, name]) => <option key={path} value={path}>{name}</option>)}
          <option value={ELSEWHERE}>رابطًا آخر</option>
        </SelectField>
        {isElsewhere && <LinkField label="الرابط" value={values.announcementLink} error={errors.announcementLink} onChange={(announcementLink) => set({ announcementLink })} />}
      </FormSection>

      <FormSection title="أقسام الصفحة" className="grid-cols-1">
        {PARTS.map(({ name, label, hint }) => <SwitchRow key={name} label={label} hint={hint} isOn={values[name]} onChange={(isOn) => set({ [name]: isOn })} />)}
      </FormSection>
    </SectionForm>
  );
}
