'use client';

import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/field';
import { Sheet } from '@/components/ui/sheet';
import { api } from '@/lib/api/browser';
import { useForm } from '../ui/use-form';

const EMPTY = { currentPassword: '', newPassword: '' };

export function PasswordSheet({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  return (
    <Sheet isOpen={isOpen} onClose={onClose} title="غيّر كلمة المرور" className="md:w-[26rem]!">
      {isOpen && <PasswordForm onDone={onClose} />}
    </Sheet>
  );
}

function PasswordForm({ onDone }: { onDone: () => void }) {
  const form = useForm({
    initial: EMPTY,
    save: (body) => api('/auth/password', { method: 'POST', body }),
    done: 'تغيّرت كلمة المرور',
    onSaved: onDone,
  });
  return (
    <form ref={form.ref} onSubmit={form.submit} className="grid gap-4 overflow-y-auto px-5 pt-1 pb-6">
      <TextField label="كلمة المرور الحالية" type="password" autoComplete="current-password" dir="ltr" required {...form.text('currentPassword')} />
      <TextField label="كلمة المرور الجديدة" type="password" autoComplete="new-password" dir="ltr" required minLength={8} hint="8 أحرف أو أكثر" {...form.text('newPassword')} />
      <Button type="submit" disabled={form.isSaving} className="mt-2">احفظ</Button>
    </form>
  );
}
