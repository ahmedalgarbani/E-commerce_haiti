'use client';

import { useRouter } from 'next/navigation';
import { Field, TextArea, TextField } from '@/components/ui/field';
import { OfferPane } from '@/features/offers/offer-pane';
import { api } from '@/lib/api/browser';
import { cx } from '@/lib/cx';
import { WEEKDAYS } from '@/lib/format';
import { localTime, weekdayOf } from '@/lib/zoned-time';
import { useFormats } from '../session';
import type { AdminOffer } from '../types';
import { ChoiceChips } from '../ui/choice-chips';
import { FormSection } from '../ui/form-section';
import { MomentField } from '../ui/moment-field';
import { NumberField } from '../ui/number-field';
import { PicturesField } from '../ui/pictures-field';
import { SaveBar } from '../ui/save-bar';
import { Segments } from '../ui/segments';
import { SwitchRow } from '../ui/switch';
import { useForm } from '../ui/use-form';
import { previewOf, toInput, type OfferValues } from './offer-values';
import { ProductsField } from './targets-field';
import { termsOf } from './terms';
import { useTargets } from './use-targets';

const KINDS: { value: AdminOffer['kind']; label: string }[] = [
  { value: 'percent', label: 'نسبة' },
  { value: 'amount', label: 'مبلغ' },
  { value: 'free_delivery', label: 'توصيل مجاني' },
];
const SCOPES: { value: AdminOffer['scope']; label: string }[] = [
  { value: 'order', label: 'الطلب كله' },
  { value: 'categories', label: 'أقسام' },
  { value: 'products', label: 'أصناف' },
];
const EVERY_DAY = WEEKDAYS.map((label, value) => ({ label, value }));

interface Props {
  /** Null while a new offer is being written. */
  offer: AdminOffer | null;
  initial: OfferValues;
  /** When the screen was opened. */
  now: string;
}

export function OfferForm({ offer, initial, now }: Props) {
  const router = useRouter();
  const { currency } = useFormats();
  const { products, categories } = useTargets();
  const form = useForm<OfferValues, AdminOffer>({
    initial,
    save: (values) => api(offer ? `/admin/offers/${offer.id}` : '/admin/offers', { method: offer ? 'PUT' : 'POST', body: toInput(values) }),
    done: offer ? 'حُفظ العرض' : 'أُضيف العرض',
    onSaved: ({ id }) => !offer && router.replace(`/admin/offers/${id}`),
  });
  const { values, errors, set, text } = form;
  const hasAmount = values.kind !== 'free_delivery';

  return (
    <form ref={form.ref} onSubmit={form.submit}>
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_21rem] xl:gap-8">
        <div className="grid grid-cols-1 gap-5">
          <FormSection title="ماذا يكسب الزبون">
            <Segments label="نوع العرض" value={values.kind} onChange={(kind) => set({ kind })} options={KINDS} className="self-end" />
            {hasAmount && (
              <NumberField
                label="قيمة الخصم"
                unit={values.kind === 'percent' ? '%' : currency.symbol}
                value={values.value}
                onChange={(value) => set({ value })}
                error={errors.value}
                hint={values.kind === 'amount' && values.scope !== 'order' ? 'يُخصم من كل قطعة' : undefined}
              />
            )}
            {hasAmount && (
              <div className="grid grid-cols-1 gap-5 sm:col-span-2">
                <div>
                  <p className="mb-1.5 text-sm font-semibold">يشمل</p>
                  <Segments label="ما يشمله العرض" value={values.scope} onChange={(scope) => set({ scope, targetIds: [] })} options={SCOPES} className="sm:w-fit" />
                </div>
                {values.scope === 'categories' && (
                  <ChoiceChips label="الأقسام المشمولة" options={categories.map(({ id, name }) => ({ value: id, label: name }))} value={values.targetIds} onChange={(targetIds) => set({ targetIds })} error={errors.targetIds} />
                )}
                {values.scope === 'products' && <ProductsField products={products} categories={categories} value={values.targetIds} onChange={(targetIds) => set({ targetIds })} error={errors.targetIds} />}
              </div>
            )}
            <NumberField label="أقل قيمة للطلب" isOptional unit={currency.symbol} value={values.minSubtotal} onChange={(minSubtotal) => set({ minSubtotal })} error={errors.minSubtotal} hint="اتركه فارغًا ليعمل مع أي طلب" />
            {values.kind === 'percent' && <NumberField label="أقصى خصم" isOptional unit={currency.symbol} value={values.maxDiscount} onChange={(maxDiscount) => set({ maxDiscount })} error={errors.maxDiscount} hint="حتى لا يكبر الخصم مع الطلبات الكبيرة" />}
          </FormSection>

          <FormSection title="كيف يحصل عليه">
            <Segments
              label="طريقة الحصول عليه"
              value={values.isCoupon ? 'coupon' : 'automatic'}
              onChange={(way) => set({ isCoupon: way === 'coupon' })}
              options={[{ value: 'automatic', label: 'تلقائي' }, { value: 'coupon', label: 'بكوبون' }]}
              className="self-end"
            />
            {values.isCoupon ? <CodeField value={values.code} onChange={(code) => set({ code })} error={errors.code} /> : <p className="self-center text-ink-2 sm:pt-6">يُحسب وحده حين تتحقق شروطه.</p>}
            <NumberField label="عدد مرات الاستخدام" isOptional isWhole unit="مرة" value={values.usageLimit} onChange={(usageLimit) => set({ usageLimit })} error={errors.usageLimit} hint={offer && offer.usedCount > 0 ? `استُخدم ${offer.usedCount} حتى الآن، والعدّ مع الطلبات المؤكدة` : 'يُعدّ مع كل طلب تؤكده'} />
          </FormSection>

          <FormSection title="متى يعمل">
            <MomentField label="يبدأ" usualTime="00:00" value={values.startsAt} onChange={(startsAt) => set({ startsAt })} error={errors.startsAt} />
            <MomentField label="ينتهي" usualTime="23:59" isOptional value={values.endsAt} onChange={(endsAt) => set({ endsAt })} error={errors.endsAt} hint="اتركه فارغًا ليبقى حتى توقفه" />
            <div className="sm:col-span-2">
              <ChoiceChips label="أيام محددة" hint={values.weekdays.length === 0 ? 'لم تختر يومًا، فالعرض يعمل كل يوم' : undefined} options={EVERY_DAY} value={values.weekdays} onChange={(weekdays) => set({ weekdays })} error={errors.weekdays} />
            </div>
          </FormSection>

          <FormSection title="كيف يظهر">
            <TextField label="عنوان العرض" maxLength={80} placeholder="مثل: حلى الخميس" {...text('title')} wrapperClassName="sm:col-span-2" />
            <TextArea label="وصفه" isOptional rows={2} maxLength={400} {...text('description')} wrapperClassName="sm:col-span-2" />
            <div className="sm:col-span-2">
              <PicturesField label="صورة" value={values.image ? [values.image] : []} onChange={([image = null]) => set({ image })} error={errors.image} hint="صورة طبق بخلفية شفافة تطل من زاوية البطاقة" />
            </div>
            <div className="grid gap-5 sm:col-span-2">
              <SwitchRow label="مفعّل" isOn={values.isActive} onChange={(isActive) => set({ isActive })} />
              <SwitchRow label="معروض في الموقع" hint={values.isCoupon ? 'أطفئه ليبقى الكوبون خاصًا بمن ترسله إليه' : 'في صفحة العروض والصفحة الرئيسية'} isOn={values.showOnHome} onChange={(showOnHome) => set({ showOnHome })} />
            </div>
          </FormSection>
        </div>
        <Preview values={values} now={now} />
      </div>
      <SaveBar isDirty={form.isDirty} isSaving={form.isSaving} onUndo={form.undo} label={offer ? undefined : 'أضف العرض'} />
    </form>
  );
}

/** Written the way customers will type it, whatever the keyboard gives. */
function CodeField({ value, onChange, error }: { value: string; onChange: (code: string) => void; error?: string }) {
  return (
    <Field label="الكوبون" error={error} hint="حروف أو أرقام بلا مسافات">
      {(props) => (
        <input {...props} value={value} onChange={(event) => onChange(event.target.value.toUpperCase().replace(/\s/g, ''))} maxLength={30} autoComplete="off" spellCheck={false} dir="auto" placeholder="QAMAR10" className={cx(props.className, 'h-12 font-semibold tracking-wide')} />
      )}
    </Field>
  );
}

function Preview({ values, now }: { values: OfferValues; now: string }) {
  const { money, currency, timeZone } = useFormats();
  const { nameOf } = useTargets();
  const today = weekdayOf(localTime(now, timeZone).date);
  return (
    <aside aria-label="معاينة" className="xl:sticky xl:top-8">
      <p className="mb-3 text-sm font-semibold text-ink-2">{values.showOnHome ? 'هكذا يراه الزبون' : 'لا يُعرض في الموقع، ولو عُرض لكان هكذا'}</p>
      <div inert className="leaded grid">
        <OfferPane offer={previewOf(values, today)} href="/menu" tone="primary" currency={currency} className="min-h-72" />
      </div>
      <p className="mt-4 rounded-2xl bg-raised px-4 py-3 font-medium">{termsOf({ ...values, value: values.value ?? 0, minSubtotal: values.minSubtotal ?? 0 }, { money, nameOf })}</p>
    </aside>
  );
}
