'use client';

import { TextArea, TextField } from '@/components/ui/field';
import type { Settings } from '@/lib/api/types';
import { useSession } from '../session';
import { FormSection } from '../ui/form-section';
import { PicturesField } from '../ui/pictures-field';
import { SwitchRow } from '../ui/switch';
import { WordsField } from '../ui/words-field';
import { SearchPreview } from './search-preview';
import { SectionForm, useSection } from './section-form';

/** Search results cut longer texts off around here. */
const SHOWN = { title: 60, description: 155 };

const lengthNote = (text: string, shown: number) => `${text.length} حرفًا، ويظهر في النتائج أول ${shown} تقريبًا`;

export function SeoForm({ initial }: { initial: Settings['seo'] }) {
  const { general } = useSession();
  const form = useSection('seo', initial);
  const { values, errors, set, text } = form;

  return (
    <SectionForm form={form} preview={<SearchPreview title={values.title || general.name} description={values.description} image={values.image} isIndexable={values.isIndexable} />}>
      <FormSection title="في نتائج البحث" className="grid-cols-1">
        <SwitchRow label="الموقع يظهر في Google" hint="أغلقه إن كان الموقع ما زال قيد التجهيز" isOn={values.isIndexable} onChange={(isIndexable) => set({ isIndexable })} />
        <TextField label="العنوان" maxLength={70} hint={lengthNote(values.title, SHOWN.title)} {...text('title')} />
        <TextArea label="الوصف" maxLength={180} hint={lengthNote(values.description, SHOWN.description)} {...text('description')} />
        <WordsField label="كلمات مفتاحية" hint="ما يكتبه الناس حين يبحثون عنك. اضغط Enter بعد كل كلمة." max={20} value={values.keywords} onChange={(keywords) => set({ keywords })} error={errors.keywords ?? Object.entries(errors).find(([path]) => path.startsWith('keywords.'))?.[1]} />
      </FormSection>

      <FormSection title="عند مشاركة الرابط">
        <PicturesField label="صورة المشاركة" value={values.image ? [values.image] : []} onChange={([image = null]) => set({ image })} error={errors.image} hint="تظهر مع الرابط في واتساب وفيسبوك. الأنسب صورة عرضية." />
        <TextField label="رمز تحقق Google" isOptional dir="ltr" maxLength={100} autoComplete="off" spellCheck={false} hint="من Google Search Console، طريقة «علامة HTML»، ما بين علامتي content" {...text('googleVerification')} />
      </FormSection>
    </SectionForm>
  );
}
