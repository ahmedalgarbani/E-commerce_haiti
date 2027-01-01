'use client';

import { CheckCircle } from '@phosphor-icons/react/ssr';
import { useState, type CSSProperties } from 'react';
import { Qamariya } from '@/components/qamariya/qamariya';
import type { Settings } from '@/lib/api/types';
import { cx } from '@/lib/cx';
import { PRESETS } from '@/lib/theme/presets';
import { buildTokens, type Glass, type Wall } from '@/lib/theme/theme';
import { FormSection } from '../ui/form-section';
import { Segments } from '../ui/segments';
import { SectionForm, useSection } from './section-form';
import { SitePreview } from './site-preview';

const GLASSES: { name: Glass; label: string; where: string }[] = [
  { name: 'primary', label: 'الأساسي', where: 'الأزرار وزر الإضافة' },
  { name: 'secondary', label: 'الثاني', where: 'الروابط وشريط الإعلان' },
  { name: 'accent', label: 'الإبراز', where: 'العروض والنجوم' },
  { name: 'support', label: 'المساند', where: 'النوافذ ولمسات الواتساب' },
];
const WALLS: { value: Wall; label: string }[] = [
  { value: 'plaster', label: 'جصّ' },
  { value: 'stone', label: 'حجر' },
  { value: 'snow', label: 'أبيض ناصع' },
];
const THEMES: { value: Settings['appearance']['defaultTheme']; label: string }[] = [
  { value: 'system', label: 'مثل جهاز الزائر' },
  { value: 'light', label: 'نهاري' },
  { value: 'dark', label: 'ليلي' },
];

const scoped = (palette: Omit<Settings['appearance'], 'defaultTheme'>): CSSProperties =>
  Object.fromEntries(Object.entries(buildTokens(palette, 'light')).map(([name, value]) => [`--${name}`, value]));
const SAMPLES = PRESETS.map(({ name, palette }) => ({ name, palette, style: scoped({ ...palette, wall: 'plaster' }) }));

export function AppearanceForm({ initial }: { initial: Settings['appearance'] }) {
  const form = useSection('appearance', initial);
  const { values, errors, set } = form;

  return (
    <SectionForm form={form} preview={<SitePreview palette={values} note="جرّب كما تشاء، فلا شيء يتغير عند الزبون حتى تحفظ." />}>
      <FormSection title="ألوان جاهزة" note="كل لوحة من أربعة ألوان متناسقة. اخترها كما هي أو عدّل عليها." className="grid-cols-2 sm:grid-cols-3">
        {SAMPLES.map(({ name, palette, style }) => {
          const isChosen = GLASSES.every((glass) => palette[glass.name].toLowerCase() === values[glass.name].toLowerCase());
          return (
            <button
              key={name}
              type="button"
              aria-pressed={isChosen}
              onClick={() => set(palette)}
              className={cx('rounded-2xl border-2 p-3 pb-2 text-center transition', isChosen ? 'border-ink' : 'border-transparent bg-sunken hover:border-line-strong')}
            >
              <span style={style} className="block"><Qamariya pattern="sunburst" /></span>
              <span className="mt-2 flex items-center justify-center gap-1.5 font-semibold">
                {isChosen && <CheckCircle size={18} weight="fill" className="text-good" />}
                {name}
              </span>
            </button>
          );
        })}
      </FormSection>

      <FormSection title="ألوانك أنت" note="اختر أي لون. الكلام يبقى مقروءًا فوقه لأن الموقع يضبط درجته بنفسه، نهارًا وليلًا." className="grid-cols-2 sm:grid-cols-4">
        {GLASSES.map(({ name, label, where }) => (
          <ColourField key={name} label={label} where={where} value={values[name]} error={errors[name]} onChange={(colour) => set({ [name]: colour })} />
        ))}
      </FormSection>

      <FormSection title="الجدار والوقت">
        <div>
          <p className="mb-1.5 text-sm font-semibold">لون الجدار</p>
          <Segments label="لون الجدار" value={values.wall} onChange={(wall) => set({ wall })} options={WALLS} />
          <p className="mt-1.5 text-sm text-ink-2">خلفية الموقع كله</p>
        </div>
        <div>
          <p className="mb-1.5 text-sm font-semibold">ما يراه الزائر أول مرة</p>
          <Segments label="ما يراه الزائر أول مرة" value={values.defaultTheme} onChange={(defaultTheme) => set({ defaultTheme })} options={THEMES} />
          <p className="mt-1.5 text-sm text-ink-2">ويستطيع تغييره بزر القمر في أعلى الموقع</p>
        </div>
      </FormSection>
    </SectionForm>
  );
}

const WHOLE_HEX = /^#[0-9a-f]{6}$/i;

interface ColourProps {
  label: string;
  where: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

/** A pane of glass that opens the colour picker, and its code for those who have one from a designer. */
function ColourField({ label, where, value, onChange, error }: ColourProps) {
  const [typed, setTyped] = useState<string | null>(null);
  const type = (text: string) => {
    const code = text.trim().startsWith('#') ? text.trim() : `#${text.trim()}`;
    setTyped(text);
    if (WHOLE_HEX.test(code)) onChange(code.toLowerCase());
  };

  return (
    <div className="text-center">
      <p className="font-semibold">{label}</p>
      <p className="min-h-10 text-[0.8125rem] leading-5 text-ink-2">{where}</p>
      <label className="colour-pane mx-auto mt-2 block" style={{ '--pane': value } as CSSProperties}>
        <span className="sr-only">{`لون ${label}`}</span>
        <input type="color" value={value} onChange={(event) => { setTyped(null); onChange(event.target.value); }} />
      </label>
      <input
        aria-label={`رمز لون ${label}`}
        aria-invalid={Boolean(error)}
        dir="ltr"
        spellCheck={false}
        maxLength={7}
        value={typed ?? value}
        onChange={(event) => type(event.target.value)}
        onBlur={() => setTyped(null)}
        className="mt-2.5 h-9 w-24 rounded-lg bg-sunken text-center text-sm tabular-nums uppercase"
      />
      {error && <p className="mt-1 text-sm font-medium text-bad">{error}</p>}
    </div>
  );
}
