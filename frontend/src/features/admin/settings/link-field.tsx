'use client';

import type { Icon } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { Field } from '@/components/ui/field';
import { cx } from '@/lib/cx';

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
  icon?: Icon;
  hint?: ReactNode;
  error?: string;
  placeholder?: string;
}

/** People paste «instagram.com/name»; an address needs its first part to work as a link. */
function complete(typed: string): string {
  const address = typed.trim();
  return address === '' || /^https?:\/\//i.test(address) ? address : `https://${address}`;
}

export function LinkField({ label, value, onChange, icon: Sign, hint, error, placeholder }: Props) {
  return (
    <Field label={label} hint={hint} error={error} isOptional>
      {(props) => (
        <span dir="ltr" className="relative block">
          {Sign && <Sign size={21} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-ink-2" />}
          <input
            {...props}
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            maxLength={300}
            value={value}
            placeholder={placeholder}
            onChange={(event) => onChange(event.target.value)}
            onBlur={() => complete(value) !== value && onChange(complete(value))}
            className={cx(props.className, 'h-12 text-[0.9375rem]!', Sign && 'ps-11!')}
          />
        </span>
      )}
    </Field>
  );
}
