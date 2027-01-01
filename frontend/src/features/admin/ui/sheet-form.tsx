'use client';

import type { FormEvent, ReactNode, RefObject } from 'react';
import { Button } from '@/components/ui/button';

interface Props {
  /** What `useForm` gives back. */
  form: { ref: RefObject<HTMLFormElement | null>; submit: (event: FormEvent) => void; isDirty: boolean; isSaving: boolean };
  action: string;
  children: ReactNode;
}

/** The inside of a side sheet that saves something: the fields scroll, and the button stays in reach. */
export function SheetForm({ form, action, children }: Props) {
  return (
    <form ref={form.ref} onSubmit={form.submit} className="flex min-h-0 flex-1 flex-col">
      <div className="grid min-h-0 flex-1 grid-cols-1 content-start gap-5 overflow-y-auto px-5 pb-5">{children}</div>
      <div className="border-t border-line p-5">
        <Button type="submit" disabled={form.isSaving || !form.isDirty} className="w-full">{action}</Button>
      </div>
    </form>
  );
}
