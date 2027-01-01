'use client';

import { Copy, MagicWand } from '@phosphor-icons/react/ssr';
import { Field } from '@/components/ui/field';
import { toast } from '@/components/ui/toaster';
import { cx } from '@/lib/cx';

interface Props {
  label: string;
  hint?: string;
  error?: string;
  value: string;
  onChange: (password: string) => void;
  isOptional?: boolean;
}

/** No letters that are mistaken for others when read out or copied by hand. */
const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789';
const LENGTH = 10;

function suggest(): string {
  const picks = crypto.getRandomValues(new Uint32Array(LENGTH));
  return Array.from(picks, (pick) => LETTERS[pick % LETTERS.length]).join('');
}

/** A password set for somebody else, shown in the open because it still has to be handed over. */
export function PasswordField({ label, hint, error, value, onChange, isOptional }: Props) {
  const copy = () =>
    navigator.clipboard.writeText(value).then(
      () => toast.done('نُسخت كلمة المرور'),
      () => toast.problem('لم تُنسخ، انسخها بيدك'),
    );
  const action = 'grid size-10 shrink-0 place-items-center rounded-lg text-ink-2 transition hover:bg-sunken hover:text-ink disabled:opacity-35';
  return (
    <Field label={label} hint={hint} error={error} isOptional={isOptional}>
      {(props) => (
        <span dir="ltr" className="relative block">
          <input {...props} value={value} onChange={(event) => onChange(event.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={200} className={cx(props.className, 'h-12 pe-24! text-start tabular-nums')} />
          <span className="absolute inset-y-0 end-1 flex items-center">
            <button type="button" title="انسخها" aria-label="انسخ كلمة المرور" disabled={!value} onClick={() => void copy()} className={action}><Copy size={20} /></button>
            <button type="button" title="اقترح كلمة مرور" aria-label="اقترح كلمة مرور" onClick={() => onChange(suggest())} className={action}><MagicWand size={20} /></button>
          </span>
        </span>
      )}
    </Field>
  );
}
