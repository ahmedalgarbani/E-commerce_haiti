'use client';

import { CircleNotch, Eye, EyeSlash } from '@phosphor-icons/react/ssr';
import { useRouter } from 'next/navigation';
import { useState, useTransition, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Field, TextField } from '@/components/ui/field';
import { api, messageOf } from '@/lib/api/browser';
import type { Account } from '@/lib/api/types';
import { cx } from '@/lib/cx';

export function SignInForm() {
  const router = useRouter();
  const [isOpening, startOpening] = useTransition();
  const [isSending, setIsSending] = useState(false);
  const [isShown, setIsShown] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setIsSending(true);
    setProblem(null);
    try {
      const { user } = await api<{ user: Pick<Account, 'kind'> }>('/auth/login', { method: 'POST', body });
      if (user.kind === 'staff') startOpening(() => router.refresh());
      else setProblem('هذا حساب عميل، وهذه الصفحة للموظفين');
    } catch (error) {
      setProblem(messageOf(error));
    }
    setIsSending(false);
  };

  const isBusy = isSending || isOpening;
  return (
    <form onSubmit={submit} className="grid gap-4">
      <TextField name="contact" type="email" label="البريد" autoComplete="username" dir="ltr" required maxLength={120} className="text-start" />
      <Field label="كلمة المرور">
        {(props) => (
          <span className="relative block">
            <input {...props} name="password" type={isShown ? 'text' : 'password'} autoComplete="current-password" dir="ltr" required maxLength={200} className={cx(props.className, 'h-12 pr-13')} />
            <button
              type="button"
              aria-label={isShown ? 'أخفِ كلمة المرور' : 'أظهر كلمة المرور'}
              onClick={() => setIsShown(!isShown)}
              className="absolute top-1 right-1 grid size-10 place-items-center rounded-lg text-ink-2 hover:bg-sunken hover:text-ink"
            >
              {isShown ? <EyeSlash size={20} /> : <Eye size={20} />}
            </button>
          </span>
        )}
      </Field>
      {problem && <p role="alert" className="font-medium text-bad">{problem}</p>}
      <Button type="submit" size="lg" disabled={isBusy} className="mt-1">
        {isBusy && <CircleNotch size={20} className="animate-spin" />}
        ادخل
      </Button>
    </form>
  );
}
