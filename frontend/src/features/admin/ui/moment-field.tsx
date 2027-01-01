'use client';

import { useState } from 'react';
import { Field } from '@/components/ui/field';
import { cx } from '@/lib/cx';
import { instantOf, localTime, type LocalTime } from '@/lib/zoned-time';
import { useSession } from '../session';

interface Props {
  label: string;
  /** An instant in ISO form, or null while there is none. */
  value: string | null;
  onChange: (value: string | null) => void;
  /** The hour to assume when only a day was picked. */
  usualTime: string;
  hint?: string;
  error?: string;
  isOptional?: boolean;
}

const EMPTY: LocalTime = { date: '', time: '' };

/** A day and an hour on the restaurant's clock, wherever the person filling it in may be. */
export function MomentField({ label, value, onChange, usualTime, hint, error, isOptional }: Props) {
  const { timeZone } = useSession().general;
  // Typing a year passes through the years 2, 20 and 202; none of them is meant.
  const read = ({ date, time }: LocalTime) => (date < '1900' ? null : instantOf({ date, time: time || usualTime }, timeZone).toISOString());
  const write = (instant: string | null) => (instant ? localTime(instant, timeZone) : EMPTY);

  const [typed, setTyped] = useState(() => write(value));
  // What is being typed stays as it is until the value is changed from outside.
  const shown = read(typed) === value ? typed : write(value);
  const change = (patch: Partial<LocalTime>) => {
    const next = { ...shown, ...patch };
    if (patch.date && !next.time) next.time = usualTime;
    setTyped(next);
    onChange(read(next));
  };

  return (
    <Field label={label} hint={hint} error={error} isOptional={isOptional}>
      {(props) => (
        <span className="grid grid-cols-[minmax(0,1fr)_8.5rem] gap-2">
          <input {...props} type="date" value={shown.date} onChange={(event) => change({ date: event.target.value })} className={cx(props.className, 'h-12 px-3! text-[0.9375rem]! tabular-nums')} />
          <input type="time" aria-label={`${label}: الساعة`} value={shown.time} disabled={!shown.date} onChange={(event) => change({ time: event.target.value })} className={cx(props.className, 'h-12 px-2.5! text-[0.9375rem]! tabular-nums')} />
        </span>
      )}
    </Field>
  );
}
