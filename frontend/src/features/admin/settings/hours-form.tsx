'use client';

import { CopySimple } from '@phosphor-icons/react/ssr';
import { IconButton } from '@/components/ui/button';
import { Field, TextField } from '@/components/ui/field';
import { toast } from '@/components/ui/toaster';
import type { DayHours, Settings } from '@/lib/api/types';
import { cx } from '@/lib/cx';
import { WEEKDAYS } from '@/lib/format';
import { groupHours, WEEK } from '@/lib/opening';
import { FormSection } from '../ui/form-section';
import { Switch } from '../ui/switch';
import { SectionForm, useSection } from './section-form';

/** An evening that ends at 2 in the morning belongs to the day it began. */
function lateNote({ isClosed, open, close }: DayHours): string | null {
  if (isClosed || !open || !close || close > open) return null;
  return close === open ? 'على مدار الساعة' : 'يغلق بعد منتصف الليل';
}

export function HoursForm({ initial }: { initial: Settings['hours'] }) {
  const form = useSection('hours', initial);
  const { values, errors, set, text } = form;
  const change = (weekday: number, patch: Partial<DayHours>) => set({ days: values.days.map((day, index) => (index === weekday ? { ...day, ...patch } : day)) });
  const copyToAll = ({ open, close }: DayHours, weekday: number) => {
    set({ days: values.days.map((day) => ({ ...day, open, close })) });
    toast.done(`كل الأيام الآن مثل ${WEEKDAYS[weekday]}`);
  };

  return (
    <SectionForm form={form}>
      <FormSection title="الدوام الأسبوعي" className="grid-cols-1">
        <ul className="-my-2 divide-y divide-line">
          {WEEK.map((weekday) => {
            const day = values.days[weekday]!;
            const name = WEEKDAYS[weekday]!;
            const note = lateNote(day);
            return (
              <li key={weekday} className="grid min-h-16 grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-2 py-2.5 sm:grid-cols-[auto_6rem_1fr_auto]">
                <Switch label={`نعمل يوم ${name}`} isOn={!day.isClosed} onChange={(isOpen) => change(weekday, { isClosed: !isOpen })} />
                <span className={cx('font-display text-lg font-semibold', day.isClosed && 'text-ink-3')}>{name}</span>
                {day.isClosed ? (
                  <span className="text-ink-2 max-sm:text-end">مغلق</span>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 max-sm:order-last max-sm:col-span-3">
                      <ClockField label={`${name}: من`} value={day.open} error={errors[`days.${weekday}.open`]} onChange={(open) => change(weekday, { open })} />
                      <span className="text-ink-2">إلى</span>
                      <ClockField label={`${name}: إلى`} value={day.close} error={errors[`days.${weekday}.close`]} onChange={(close) => change(weekday, { close })} />
                      {note && <span className="text-sm text-ink-2">{note}</span>}
                    </div>
                    <IconButton aria-label={`انسخ دوام ${name} إلى كل الأيام`} title="انسخه إلى كل الأيام" onClick={() => copyToAll(day, weekday)} className="text-ink-2">
                      <CopySimple size={21} />
                    </IconButton>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      </FormSection>

      <FormSection title="كما يقرؤها الزبون">
        <dl className="grid content-start gap-1.5 rounded-2xl bg-sunken px-5 py-4">
          {groupHours(values.days).map(({ label, text: hours }) => (
            <div key={label} className="flex flex-wrap justify-between gap-x-4">
              <dt className="font-semibold">{label}</dt>
              <dd className="tabular-nums">{hours}</dd>
            </div>
          ))}
          {values.note && <p className="mt-1 text-sm text-ink-2">{values.note}</p>}
        </dl>
        <TextField label="ملاحظة تحتها" isOptional maxLength={160} placeholder="في رمضان نفتح من العصر إلى السحور" {...text('note')} />
      </FormSection>
    </SectionForm>
  );
}

function ClockField({ label, value, onChange, error }: { label: string; value: string; onChange: (value: string) => void; error?: string }) {
  return (
    <Field label={label} error={error} hideLabel className="w-32">
      {(props) => <input {...props} type="time" required value={value} onChange={(event) => onChange(event.target.value)} className={cx(props.className, 'h-11 px-2.5! text-[0.9375rem]! tabular-nums')} />}
    </Field>
  );
}
