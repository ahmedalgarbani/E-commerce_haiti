'use client';

import { useId, type ComponentProps, type ReactNode } from 'react';
import { cx } from '@/lib/cx';

const CONTROL =
  'w-full rounded-xl border-[1.5px] border-line-strong/60 bg-raised px-4 text-base text-ink transition placeholder:text-ink-3 hover:border-line-strong focus:border-secondary-text focus:outline-none focus:ring-3 focus:ring-secondary-soft aria-invalid:border-bad disabled:opacity-60';

interface FieldProps {
  label: string;
  hint?: ReactNode;
  error?: string;
  isOptional?: boolean;
  /** For rows of repeated fields; the label is still read out. */
  hideLabel?: boolean;
  className?: string;
  children: (props: { id: string; 'aria-invalid': boolean; 'aria-describedby': string | undefined; className: string }) => ReactNode;
}

/** Label, control, hint and error, wired together for screen readers. */
export function Field({ label, hint, error, isOptional, hideLabel, className, children }: FieldProps) {
  const id = useId();
  const noteId = `${id}-note`;
  const note = error ?? hint;
  return (
    <div className={className}>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'mb-1.5 flex items-baseline gap-2 text-sm font-semibold'}>
        {label}
        {isOptional && <span className="font-normal text-ink-3">اختياري</span>}
      </label>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': note ? noteId : undefined, className: CONTROL })}
      {note && (
        <p id={noteId} className={cx('mt-1.5 text-sm', error ? 'font-medium text-bad' : 'text-ink-2')}>
          {note}
        </p>
      )}
    </div>
  );
}

type Extra = Omit<FieldProps, 'children' | 'className'> & { wrapperClassName?: string };

export function TextField({ label, hint, error, isOptional, hideLabel, wrapperClassName, className, ...input }: Extra & ComponentProps<'input'>) {
  return (
    <Field label={label} hint={hint} error={error} isOptional={isOptional} hideLabel={hideLabel} className={wrapperClassName}>
      {(props) => <input {...props} {...input} className={cx(props.className, 'h-12', className)} />}
    </Field>
  );
}

export function TextArea({ label, hint, error, isOptional, wrapperClassName, className, rows = 3, ...input }: Extra & ComponentProps<'textarea'>) {
  return (
    <Field label={label} hint={hint} error={error} isOptional={isOptional} className={wrapperClassName}>
      {(props) => <textarea rows={rows} {...props} {...input} className={cx(props.className, 'resize-y py-3 leading-relaxed', className)} />}
    </Field>
  );
}

export function SelectField({ label, hint, error, isOptional, wrapperClassName, className, children, ...input }: Extra & ComponentProps<'select'>) {
  return (
    <Field label={label} hint={hint} error={error} isOptional={isOptional} className={wrapperClassName}>
      {(props) => (
        <select {...props} {...input} className={cx(props.className, 'select h-12', className)}>
          {children}
        </select>
      )}
    </Field>
  );
}
