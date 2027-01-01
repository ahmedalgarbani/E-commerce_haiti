'use client';

import { Package, Pepper } from '@phosphor-icons/react/ssr';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { SelectField, TextArea, TextField } from '@/components/ui/field';
import { ProductCard } from '@/features/menu/product-card';
import { api } from '@/lib/api/browser';
import { number } from '@/lib/format';
import { toneAt } from '@/lib/tones';
import { StockSheet } from '../movements/stock-sheet';
import { useCan, useFormats } from '../session';
import type { AdminCategory, ProductDetail } from '../types';
import { FormSection } from '../ui/form-section';
import { NumberField } from '../ui/number-field';
import { PicturesField } from '../ui/pictures-field';
import { SaveBar } from '../ui/save-bar';
import { Segments } from '../ui/segments';
import { SwitchRow } from '../ui/switch';
import { useForm } from '../ui/use-form';
import { WordsField } from '../ui/words-field';
import { OptionGroupsField } from './option-groups-field';
import { blankProduct, previewOf, toInput, valuesOf, type ProductValues } from './product-values';

const SPICE = ['بلا حرارة', 'خفيف', 'وسط', 'حار'];

interface Props {
  /** Null while a new dish is being written. */
  product: ProductDetail | null;
  categories: AdminCategory[];
  startIn?: string;
}

export function ProductForm({ product, categories, startIn }: Props) {
  const router = useRouter();
  const { currency } = useFormats();
  const form = useForm<ProductValues, ProductDetail>({
    initial: product ? valuesOf(product) : blankProduct(startIn),
    save: (values) => api(product ? `/admin/products/${product.id}` : '/admin/products', { method: product ? 'PUT' : 'POST', body: toInput(values) }),
    done: product ? 'حُفظ الصنف' : 'أُضيف الصنف إلى القائمة',
    reread: valuesOf,
    onSaved: ({ id }) => !product && router.replace(`/admin/products/${id}`),
  });
  const { values, errors, set, text } = form;
  const [isCounting, setIsCounting] = useState(false);

  return (
    <>
      <form ref={form.ref} onSubmit={form.submit}>
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_19rem] xl:gap-8">
          <div className="grid grid-cols-1 gap-5">
            <FormSection title="الأساسيات">
              <TextField label="اسم الصنف" maxLength={80} {...text('name')} wrapperClassName="sm:col-span-2" />
              <SelectField label="القسم" {...text('categoryId')}>
                <option value="" disabled>اختر القسم</option>
                {categories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </SelectField>
              <NumberField label="السعر" unit={currency.symbol} value={values.price} onChange={(price) => set({ price })} error={errors.price} />
              <TextField label="الوصف القصير" isOptional hint="سطر واحد تحت الاسم في القائمة" maxLength={160} {...text('summary')} wrapperClassName="sm:col-span-2" />
              <TextArea label="الوصف الكامل" isOptional hint="يظهر في صفحة الصنف، وتقرؤه محركات البحث" rows={4} maxLength={2000} {...text('description')} wrapperClassName="sm:col-span-2" />
            </FormSection>

            <FormSection title="الصور والمكونات" className="sm:grid-cols-1">
              <PicturesField label="الصور" max={6} value={values.images} onChange={(images) => set({ images })} error={errors.images} hint="الأولى تظهر في القائمة. الصورة ذات الخلفية الشفافة تطفو داخل نافذتها." />
              <WordsField label="المكونات" max={30} value={values.ingredients} onChange={(ingredients) => set({ ingredients })} error={errors.ingredients} placeholder="لحم، بصل، طماطم" hint="افصل بينها بفاصلة. الزبون يبحث بها أيضًا." />
            </FormSection>

            <FormSection title="ما يهم الزبون">
              <NumberField label="يجهز في" unit="دقيقة" isWhole isOptional value={values.prepMinutes} onChange={(prepMinutes) => set({ prepMinutes })} error={errors.prepMinutes} />
              <NumberField label="يكفي" unit="شخص" isWhole value={values.serves} onChange={(serves) => set({ serves })} error={errors.serves} />
              <NumberField label="يُطلب قبلها بـ" unit="ساعة" isWhole isOptional value={values.leadHours} onChange={(leadHours) => set({ leadHours })} error={errors.leadHours} hint="للكيك وما يحتاج حجزًا. اتركه فارغًا إن كان يُطلب في وقته." />
              <div>
                <p className="mb-1.5 text-sm font-semibold">الحرارة</p>
                <Segments
                  label="درجة الحرارة"
                  value={String(values.spiceLevel)}
                  onChange={(level) => set({ spiceLevel: Number(level) })}
                  options={SPICE.map((label, level) => ({
                    value: String(level),
                    label: <>{level > 0 && <Pepper size={16} weight="fill" className="text-primary-text max-sm:hidden" />}{label}</>,
                  }))}
                />
              </div>
            </FormSection>

            <FormSection title="الخيارات" note="أسئلة يجيب عنها الزبون قبل أن يضيف الصنف إلى سفرته، مثل الحجم والإضافات." className="sm:grid-cols-1">
              <OptionGroupsField value={values.optionGroups} onChange={(optionGroups) => set({ optionGroups })} errors={errors} />
            </FormSection>

            <FormSection title="الظهور والكمية" className="sm:grid-cols-1">
              <SwitchRow label="ظاهر في الموقع" isOn={values.isPublished} onChange={(isPublished) => set({ isPublished })} />
              <SwitchRow label="متوفر اليوم" hint="حين ينفد تُغلق نافذته في القائمة ولا يُطلب" isOn={values.availability === 'available'} onChange={(isOn) => set({ availability: isOn ? 'available' : 'sold_out' })} />
              <SwitchRow label="من المختارات" hint="يظهر مع الأكثر طلبًا في الصفحة الرئيسية" isOn={values.isFeatured} onChange={(isFeatured) => set({ isFeatured })} />
              <StockFields product={product} values={values} set={set} errors={errors} onCount={() => setIsCounting(true)} />
            </FormSection>
          </div>
          <Preview product={product} values={values} categories={categories} />
        </div>
        <SaveBar isDirty={form.isDirty} isSaving={form.isSaving} onUndo={form.undo} label={product ? undefined : 'أضف الصنف'} />
      </form>
      <StockSheet isOpen={isCounting} product={product} onClose={() => setIsCounting(false)} />
    </>
  );
}

type StockProps = Pick<ReturnType<typeof useForm<ProductValues>>, 'values' | 'set' | 'errors'> & { product: ProductDetail | null; onCount: () => void };

function StockFields({ product, values, set, errors, onCount }: StockProps) {
  const mayCount = useCan('stock.manage');
  return (
    <div className="grid gap-5 border-t border-line pt-5">
      <SwitchRow label="عدّ الكمية" hint="ينقص العدد مع كل طلب تؤكده، ويُغلق الصنف حين ينتهي" isOn={values.trackStock} onChange={(trackStock) => set({ trackStock })} />
      {values.trackStock && (
        <div className="grid items-start gap-5 sm:grid-cols-2">
          {product === null && <NumberField label="الموجود الآن" unit="قطعة" isWhole value={values.openingStock} onChange={(openingStock) => set({ openingStock })} error={errors.openingStock} />}
          {product?.trackStock && (
            <div className="flex items-center justify-between gap-4 rounded-2xl bg-sunken py-2 ps-4 pe-2">
              <p className="flex items-center gap-2 font-medium">
                <Package size={20} className="text-ink-2" />
                الموجود <span className="text-xl font-semibold tabular-nums">{number(product.stockQty)}</span>
              </p>
              {mayCount && <Button look="outline" size="sm" onClick={onCount}>سجّل حركة</Button>}
            </div>
          )}
          {product && !product.trackStock && <p className="rounded-2xl bg-sunken px-4 py-3 text-ink-2">احفظ الصنف أولًا، ثم سجّل الكمية الموجودة هنا.</p>}
          <NumberField label="نبّهني عند" unit="قطعة" isWhole value={values.lowStockAt} onChange={(lowStockAt) => set({ lowStockAt })} error={errors.lowStockAt} hint="ويرى الزبون «باقي 3» حين يقل عن هذا العدد" />
        </div>
      )}
    </div>
  );
}

/** The very card customers will see, following every letter that is typed. */
function Preview({ product, values, categories }: { product: ProductDetail | null; values: ProductValues; categories: AdminCategory[] }) {
  const { currency } = useFormats();
  const place = categories.findIndex(({ id }) => id === values.categoryId);
  const stockQty = product ? product.stockQty : (values.openingStock ?? 0);
  const rating = product && product.ratingCount > 0 ? { average: product.ratingAvg, count: product.ratingCount } : null;
  return (
    <aside aria-label="معاينة" className="xl:sticky xl:top-8">
      <p className="mb-5 text-sm font-semibold text-ink-2">{values.isPublished ? 'هكذا يراه الزبون' : 'مخفي الآن، وهكذا سيظهر'}</p>
      <div inert className="w-64 max-xl:mx-auto xl:w-full">
        <ProductCard item={previewOf(values, stockQty, rating)} course={categories[place]?.course ?? 'main'} tone={toneAt(Math.max(0, place))} currency={currency} />
      </div>
    </aside>
  );
}
