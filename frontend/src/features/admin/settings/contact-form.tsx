'use client';

import { ArrowSquareOut, FacebookLogo, InstagramLogo, SnapchatLogo, TiktokLogo, XLogo } from '@phosphor-icons/react/ssr';
import { SelectField, TextField } from '@/components/ui/field';
import type { Settings } from '@/lib/api/types';
import { whatsappLink } from '@/lib/whatsapp';
import { useSession } from '../session';
import { FormSection } from '../ui/form-section';
import { LinkField } from './link-field';
import { COUNTRIES } from './places';
import { SectionForm, useSection } from './section-form';

const NETWORKS = [
  { name: 'instagram', label: 'إنستغرام', icon: InstagramLogo, like: 'instagram.com/qamariya' },
  { name: 'facebook', label: 'فيسبوك', icon: FacebookLogo, like: 'facebook.com/qamariya' },
  { name: 'tiktok', label: 'تيك توك', icon: TiktokLogo, like: 'tiktok.com/@qamariya' },
  { name: 'snapchat', label: 'سناب شات', icon: SnapchatLogo, like: 'snapchat.com/add/qamariya' },
  { name: 'x', label: 'إكس', icon: XLogo, like: 'x.com/qamariya' },
] as const;

export function ContactForm({ initial }: { initial: Settings['contact'] }) {
  const { general } = useSession();
  const form = useSection('contact', initial);
  const { values, errors, set, text, isDirty } = form;
  const link = (name: (typeof NETWORKS)[number]['name'] | 'mapUrl') => ({ value: values[name], error: errors[name], onChange: (value: string) => set({ [name]: value }) });

  return (
    <SectionForm form={form}>
      <FormSection title="رقم الواتساب" note="كل طلب يُحفظ هنا أولًا، ثم يُفتح للزبون واتساب على هذا الرقم برسالة الطلب كاملة.">
        <TextField label="الرقم" dir="ltr" inputMode="tel" autoComplete="off" maxLength={20} className="text-end tabular-nums" placeholder="771234567" hint="اكتبه كما تكتبه في هاتفك، ونضيف نحن مفتاح الدولة" {...text('whatsapp')} />
        <SelectField
          label="الدولة"
          value={values.country}
          error={errors.country ?? errors.countryCode}
          hint={`أرقام الزبائن المحلية تُقرأ على أنها ‎+${values.countryCode}`}
          onChange={(event) => {
            const chosen = COUNTRIES.find(({ code }) => code === event.target.value);
            if (chosen) set({ country: chosen.code, countryCode: chosen.dial });
          }}
        >
          {!COUNTRIES.some(({ code }) => code === values.country) && <option value={values.country}>{values.country}</option>}
          {COUNTRIES.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
        </SelectField>
        {!isDirty && values.whatsapp ? (
          <a href={whatsappLink(values.whatsapp, `تجربة من موقع ${general.name}`)} target="_blank" rel="noopener" className="inline-flex min-h-10 w-fit items-center gap-2 font-semibold text-support-text underline-offset-4 hover:underline">
            <ArrowSquareOut size={19} />
            افتح محادثة للتأكد أن الرقم صحيح
          </a>
        ) : (
          !values.whatsapp && <p className="rounded-2xl bg-warn-soft px-4 py-3 text-sm font-medium text-warn sm:col-span-2">من دون رقم تُحفظ الطلبات في اللوحة، لكن الزبون لا يجد من يرسل إليه.</p>
        )}
      </FormSection>

      <FormSection title="طرق أخرى للتواصل">
        <TextField label="الهاتف" isOptional dir="ltr" inputMode="tel" maxLength={30} className="text-end tabular-nums" {...text('phone')} />
        <TextField label="البريد الإلكتروني" isOptional dir="ltr" inputMode="email" maxLength={200} className="text-end" {...text('email')} />
      </FormSection>

      <FormSection title="العنوان">
        <TextField label="المدينة" maxLength={60} {...text('city')} />
        <TextField label="العنوان" maxLength={200} placeholder="الشارع وأقرب معلم" {...text('address')} />
        <div className="sm:col-span-2">
          <LinkField label="رابط الموقع على الخريطة" hint="من خرائط Google: مشاركة، ثم نسخ الرابط" {...link('mapUrl')} />
        </div>
      </FormSection>

      <FormSection title="حسابات التواصل" note="ما تتركه فارغًا لا يظهر في الموقع.">
        {NETWORKS.map(({ name, label, icon, like }) => <LinkField key={name} label={label} icon={icon} placeholder={like} {...link(name)} />)}
      </FormSection>
    </SectionForm>
  );
}
