'use client';

import { SelectField, TextField } from '@/components/ui/field';
import { Sheet } from '@/components/ui/sheet';
import { api } from '@/lib/api/browser';
import type { Course } from '@/lib/api/types';
import type { AdminCategory } from '../types';
import { PicturesField } from '../ui/pictures-field';
import { SheetForm } from '../ui/sheet-form';
import { SwitchRow } from '../ui/switch';
import { useForm } from '../ui/use-form';

export const COURSES: Record<Course, string> = { main: 'وجبات رئيسية', side: 'مقبلات وإضافات', dessert: 'حلويات', drink: 'مشروبات' };

interface Props {
  isOpen: boolean;
  /** Null adds a new one. */
  category: AdminCategory | null;
  onClose: () => void;
}

export function CategorySheet({ isOpen, category, onClose }: Props) {
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title={category ? category.name : 'قسم جديد'} place="side">
      {isOpen && <CategoryForm category={category} onClose={onClose} />}
    </Sheet>
  );
}

function CategoryForm({ category, onClose }: Omit<Props, 'isOpen'>) {
  const form = useForm({
    initial: {
      name: category?.name ?? '',
      description: category?.description ?? '',
      course: category?.course ?? 'main',
      image: category?.image ?? null,
      isHighlighted: category?.isHighlighted ?? false,
      isPublished: category?.isPublished ?? true,
    },
    save: (values) => api(category ? `/admin/categories/${category.id}` : '/admin/categories', { method: category ? 'PUT' : 'POST', body: values }),
    done: category ? 'حُفظ القسم' : 'أُضيف القسم',
    onSaved: onClose,
  });
  const { values, errors, set, text } = form;
  return (
    <SheetForm form={form} action={category ? 'احفظ' : 'أضف القسم'}>
      <TextField label="اسم القسم" maxLength={40} {...text('name')} />
      <SelectField label="نوعه" hint="يساعد «رتّب عزومتك» على اقتراح سفرة متكاملة" {...text('course')}>
        {Object.entries(COURSES).map(([course, label]) => <option key={course} value={course}>{label}</option>)}
      </SelectField>
      <TextField label="وصف قصير" isOptional maxLength={200} {...text('description')} />
      <PicturesField label="صورته" value={values.image ? [values.image] : []} onChange={([image = null]) => set({ image })} error={errors.image} hint="تظهر في نافذة القسم في الصفحة الرئيسية" />
      <SwitchRow label="بارز في الواجهة" hint="يأخذ نافذة كبيرة في الصفحة الرئيسية" isOn={values.isHighlighted} onChange={(isHighlighted) => set({ isHighlighted })} />
      <SwitchRow label="ظاهر في الموقع" hint="إخفاؤه يخفي أصنافه كلها" isOn={values.isPublished} onChange={(isPublished) => set({ isPublished })} />
    </SheetForm>
  );
}
