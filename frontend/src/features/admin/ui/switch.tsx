'use client';

import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';

interface Props {
  isOn: boolean;
  onChange: (isOn: boolean) => void;
  label: string;
  disabled?: boolean;
}

export function Switch({ isOn, onChange, label, disabled }: Props) {
  return (
    <button type="button" role="switch" aria-checked={isOn} aria-label={label} disabled={disabled} onClick={() => onChange(!isOn)} className="switch disabled:opacity-50" />
  );
}

/** A switch with its words beside it, for forms. */
export function SwitchRow({ hint, className, ...props }: Props & { hint?: ReactNode; className?: string }) {
  return (
    <div className={cx('flex items-center justify-between gap-5', className)}>
      <div className="min-w-0">
        <p className="font-semibold">{props.label}</p>
        {hint && <p className="text-sm text-ink-2">{hint}</p>}
      </div>
      <Switch {...props} />
    </div>
  );
}
