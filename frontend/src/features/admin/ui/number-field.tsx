'use client';

import { useState } from 'react';
import { Field } from '@/components/ui/field';
import { cx } from '@/lib/cx';
import { parseNumber } from '@/lib/digits';

interface Props {
  label: string;
  value: number | null;
  /** Null when the field is empty or cannot be read as a number. */
  onChange: (value: number | null) => void;
  /** Written after the number: ر.ي، دقيقة، شخص. */
  unit?: string;
  hint?: string;
  error?: string;
  isOptional?: boolean;
  hideLabel?: boolean;
  isWhole?: boolean;
  placeholder?: string;
  className?: string;
}

/** Takes digits from any keyboard, Arabic or Latin, and hands back a number. */
export function NumberField({ label, value, onChange, unit, hint, error, isOptional, hideLabel, isWhole, placeholder, className }: Props) {
  const [typed, setTyped] = useState(value === null ? '' : String(value));
  // What was typed stays as it is, «1.» included, until the value is changed from outside.
  const shown = parseNumber(typed) === value ? typed : value === null ? '' : String(value);
  const isUnreadable = typed !== '' && parseNumber(typed) === null && value === null;

  return (
    <Field label={label} hint={hint} error={error ?? (isUnreadable ? 'اكتب رقمًا' : undefined)} isOptional={isOptional} hideLabel={hideLabel} className={className}>
      {(props) => (
        <span className="relative block">
          <input
            {...props}
            type="text"
            inputMode={isWhole ? 'numeric' : 'decimal'}
            autoComplete="off"
            value={isUnreadable ? typed : shown}
            placeholder={placeholder}
            onChange={(event) => {
              setTyped(event.target.value);
              onChange(parseNumber(event.target.value));
            }}
            className={cx(props.className, 'h-12 tabular-nums', unit && 'pe-16')}
          />
          {unit && <span className="pointer-events-none absolute end-4 top-1/2 -translate-y-1/2 text-sm text-ink-2">{unit}</span>}
        </span>
      )}
    </Field>
  );
}
