'use client';

import { SelectField, TextArea, TextField } from '@/components/ui/field';
import type { Settings } from '@/lib/api/types';
import { clock, money } from '@/lib/format';
import { FormSection } from '../ui/form-section';
import { PicturesField } from '../ui/pictures-field';
import { SwitchRow } from '../ui/switch';
import { useNow } from '../ui/use-now';
import { CURRENCIES, TIME_ZONES } from './places';
import { SectionForm, useSection } from './section-form';

export function GeneralForm({ initial }: { initial: Settings['general'] }) {
  const form = useSection('general', initial);
  const { values, errors, set, text } = form;
  const { currency } = values;
  const now = new Date(useNow(30_000)).toISOString();
  const isKnown = (zone: string) => TIME_ZONES.some(([known]) => known === zone);

  return (
    <SectionForm form={form}>
      <FormSection title="الاسم والتعريف">
        <TextField label="اسم المطعم" maxLength={40} {...text('name')} />
        <TextField label="وصف قصير" maxLength={90} hint="سطر واحد تحت الاسم" {...text('tagline')} />
        <TextArea label="نبذة عن المطعم" isOptional rows={5} maxLength={1200} wrapperClassName="sm:col-span-2" hint="تظهر في صفحة «عن المطعم»" {...text('about')} />
        <PicturesField
          label="الشعار"
          value={values.logo ? [values.logo] : []}
          onChange={([logo = null]) => set({ logo })}
          error={errors.logo}
          hint="بخلفية شفافة يبدو أجمل في النهار والليل. من دونه نرسم نافذة ملوّنة بألوانك."
        />
      </FormSection>

      <FormSection title="العملة والتوقيت" note="تغيير العملة لا يحوّل الأسعار المسجّلة، بل يغيّر طريقة كتابتها فقط.">
        <SelectField
          label="العملة"
          value={currency.code}
          error={errors['currency.code']}
          onChange={(event) => {
            const chosen = CURRENCIES.find(({ code }) => code === event.target.value);
            if (chosen) set({ currency: { code: chosen.code, symbol: chosen.symbol, decimals: chosen.decimals } });
          }}
        >
          {!CURRENCIES.some(({ code }) => code === currency.code) && <option value={currency.code}>{currency.code}</option>}
          {CURRENCIES.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
        </SelectField>
        <TextField label="رمزها بجانب السعر" maxLength={8} value={currency.symbol} error={errors['currency.symbol']} onChange={(event) => set({ currency: { ...currency, symbol: event.target.value } })} />
        <SwitchRow
          label="أسعار فيها كسور"
          hint={`مثل ${money(12.5, { ...currency, decimals: 2 })}`}
          isOn={currency.decimals > 0}
          onChange={(hasFractions) => set({ currency: { ...currency, decimals: hasFractions ? 2 : 0 } })}
          className="min-h-12 self-center"
        />
        <SelectField label="توقيت المطعم" hint={`الساعة هناك الآن ${clock(now, values.timeZone)}`} {...text('timeZone')}>
          {!isKnown(values.timeZone) && <option value={values.timeZone}>{values.timeZone}</option>}
          {TIME_ZONES.map(([zone, name]) => <option key={zone} value={zone}>{name}</option>)}
        </SelectField>
      </FormSection>
    </SectionForm>
  );
}
