'use client';

import { useMemo } from 'react';
import { SelectField } from '@/components/ui/field';
import { useShop } from '@/features/shop/shop-context';
import { cx } from '@/lib/cx';
import { hours } from '@/lib/format';
import { bookableDays } from './schedule';

interface Props {
  value: string | null;
  onChange: (at: string | null) => void;
  /** Hours the kitchen needs for what is on the tray. Above zero, a time must be chosen. */
  leadHours: number;
  error?: string;
}

/** "As soon as possible", or a day and an hour the kitchen can really keep. */
export function SchedulePicker({ value, onChange, leadHours, error }: Props) {
  const { hours: opening, general, openState } = useShop();
  const days = useMemo(() => bookableDays({ days: opening.days, timeZone: general.timeZone, leadHours }), [opening.days, general.timeZone, leadHours]);
  const chosenDay = days.find((day) => day.slots.some((slot) => slot.at === value));
  const mustChoose = leadHours > 0;
  const firstSlotOf = (date: string) => days.find((day) => day.date === date)?.slots[0]?.at ?? null;

  const choice = (label: string, isOn: boolean, choose: () => void) => (
    <button
      type="button"
      aria-pressed={isOn}
      onClick={choose}
      className={cx('min-h-12 rounded-2xl border-[1.5px] px-5 font-semibold transition active:scale-95', isOn ? 'border-tone-text bg-tone-soft text-tone-text' : 'border-line-strong/60 bg-raised hover:border-line-strong')}
    >
      {label}
    </button>
  );

  return (
    <div>
      {mustChoose ? (
        <p className="mb-4 text-ink-2">في سفرتك صنف يحتاج {hours(leadHours)} من التحضير، فاختر موعدًا بعدها.</p>
      ) : (
        <div className="flex flex-wrap gap-2.5">
          {choice(openState.isOpen ? 'في أقرب وقت' : 'أول ما نفتح', value === null, () => onChange(null))}
          {days.length > 0 && choice('في موعد أحدده', value !== null, () => onChange(chosenDay ? value : days[0]!.slots[0]!.at))}
        </div>
      )}
      {(mustChoose || value !== null) && (
        <div className="mt-5 grid max-w-lg grid-cols-2 gap-4">
          <SelectField label="اليوم" value={chosenDay?.date ?? ''} onChange={(event) => onChange(firstSlotOf(event.target.value))} error={error}>
            <option value="" disabled>اختر اليوم</option>
            {days.map((day) => <option key={day.date} value={day.date}>{day.label}</option>)}
          </SelectField>
          <SelectField label="الساعة" value={chosenDay ? value! : ''} onChange={(event) => onChange(event.target.value)} disabled={!chosenDay}>
            {chosenDay ? chosenDay.slots.map((slot) => <option key={slot.at} value={slot.at}>{slot.label}</option>) : <option value="">بعد اليوم</option>}
          </SelectField>
        </div>
      )}
    </div>
  );
}
