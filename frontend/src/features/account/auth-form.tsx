'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/field';
import { api, ApiError, messageOf } from '@/lib/api/browser';
import type { Account } from '@/lib/api/types';
import { cx } from '@/lib/cx';

type SignedIn = Pick<Account, 'id' | 'kind' | 'name'>;

/** A short account: a name, a number or an email, and a password. */
export function AuthForm({ onDone }: { onDone: (user: SignedIn) => void }) {
  const [isNew, setIsNew] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [problem, setProblem] = useState<{ message: string; fields: Record<string, string> } | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setIsSending(true);
    setProblem(null);
    try {
      const { user } = await api<{ user: SignedIn }>(isNew ? '/auth/register' : '/auth/login', { method: 'POST', body });
      onDone(user);
    } catch (error) {
      setProblem({ message: messageOf(error), fields: error instanceof ApiError ? error.fields : {} });
      setIsSending(false);
    }
  };

  const fields = problem?.fields ?? {};
  return (
    <form onSubmit={submit} className="grid gap-4">
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-sunken p-1">
        {[true, false].map((forNew) => (
          <button
            key={String(forNew)}
            type="button"
            aria-pressed={isNew === forNew}
            onClick={() => setIsNew(forNew)}
            className={cx('min-h-11 rounded-xl font-semibold transition', isNew === forNew ? 'bg-raised shadow-float' : 'text-ink-2')}
          >
            {forNew ? 'حساب جديد' : 'عندي حساب'}
          </button>
        ))}
      </div>
      {isNew && <TextField name="name" label="اسمك" hint="يظهر بجانب تقييمك" autoComplete="name" required maxLength={60} error={fields.name} />}
      <TextField name="contact" label="رقم الجوال أو البريد" autoComplete="username" required maxLength={120} error={fields.contact} />
      <TextField
        name="password"
        type="password"
        label="كلمة المرور"
        hint={isNew ? '8 أحرف أو أكثر' : undefined}
        autoComplete={isNew ? 'new-password' : 'current-password'}
        required
        minLength={isNew ? 8 : 1}
        error={fields.password}
      />
      {problem && Object.keys(fields).length === 0 && <p role="alert" className="font-medium text-bad">{problem.message}</p>}
      <Button type="submit" size="lg" disabled={isSending}>{isNew ? 'أنشئ الحساب وأكمل' : 'ادخل وأكمل'}</Button>
    </form>
  );
}
