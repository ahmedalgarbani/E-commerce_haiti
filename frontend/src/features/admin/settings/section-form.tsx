'use client';

import { useRouter } from 'next/navigation';
import type { FormEvent, ReactNode, RefObject } from 'react';
import { api } from '@/lib/api/browser';
import type { Settings } from '@/lib/api/types';
import { SaveBar } from '../ui/save-bar';
import { useForm } from '../ui/use-form';

/** One section of the settings as a form. The panel takes its own name and colours from them too, so it is drawn again after saving. */
export function useSection<Name extends keyof Settings>(name: Name, initial: Settings[Name]) {
  const router = useRouter();
  return useForm<Settings[Name], Settings[Name]>({
    initial,
    save: (values) => api(`/admin/settings/${name}`, { method: 'PUT', body: values }),
    done: 'حُفظ، والموقع محدّث الآن',
    reread: (saved) => saved,
    onSaved: () => router.refresh(),
  });
}

interface Props {
  form: { ref: RefObject<HTMLFormElement | null>; submit: (event: FormEvent) => void; isDirty: boolean; isSaving: boolean; undo: () => void };
  /** Stands beside the fields when there is room: what the customer will see. */
  preview?: ReactNode;
  children: ReactNode;
}

export function SectionForm({ form, preview, children }: Props) {
  return (
    <form ref={form.ref} onSubmit={form.submit}>
      <div className={preview ? 'grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_21rem] xl:gap-8' : undefined}>
        <div className="grid max-w-4xl grid-cols-1 gap-5">{children}</div>
        {preview && <div className="xl:sticky xl:top-8">{preview}</div>}
      </div>
      <SaveBar isDirty={form.isDirty} isSaving={form.isSaving} onUndo={form.undo} />
    </form>
  );
}
