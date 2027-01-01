'use client';

import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { toast } from '@/components/ui/toaster';
import { ApiError } from '@/lib/api/browser';

type TextNames<Values> = { [Name in keyof Values]: Values[Name] extends string ? Name : never }[keyof Values] & string;

interface Options<Values, Output> {
  initial: Values;
  save: (values: Values) => Promise<Output>;
  done: string;
  /** The saved record as form values again, for parts the server completes itself, such as new ids. */
  reread?: (output: Output) => Values;
  onSaved?: (output: Output) => void;
}

/** The state of one form: what is typed, what is wrong with it, and whether it differs from what is saved. */
export function useForm<Values extends object, Output = unknown>({ initial, save, done, reread, onSaved }: Options<Values, Output>) {
  const [saved, setSaved] = useState(initial);
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const form = useRef<HTMLFormElement>(null);
  const isDirty = JSON.stringify(values) !== JSON.stringify(saved);

  const { mutate, isPending } = useMutation<Output, Error, () => Promise<Output>>({
    mutationFn: (send) => send(),
    onSuccess: (output) => {
      const settled = reread ? reread(output) : values;
      setSaved(settled);
      setValues(settled);
      toast.done(done);
      onSaved?.(output);
    },
    onError: (error) => setErrors(error instanceof ApiError ? error.fields : {}),
  });
  const submitAs = (send: () => Promise<Output>) => {
    setErrors({});
    mutate(send);
  };

  useEffect(() => {
    if (Object.keys(errors).length > 0) form.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus();
  }, [errors]);

  const set = (patch: Partial<Values>) => {
    setValues((current) => ({ ...current, ...patch }));
    // A message goes away as soon as its field, or anything inside it, is touched.
    const touched = Object.keys(patch);
    setErrors((current) => {
      const left = Object.entries(current).filter(([path]) => !touched.some((name) => path === name || path.startsWith(`${name}.`)));
      return left.length === Object.keys(current).length ? current : Object.fromEntries(left);
    });
  };

  return {
    ref: form,
    values,
    errors,
    set,
    isDirty,
    isSaving: isPending,
    /** Everything a plain text input needs. */
    text: <Name extends TextNames<Values>>(name: Name) => ({
      name,
      value: values[name] as string,
      error: errors[name],
      onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => set({ [name]: event.target.value } as unknown as Partial<Values>),
    }),
    submit: (event?: FormEvent) => {
      event?.preventDefault();
      submitAs(() => save(values));
    },
    /** Sends something other than the plain values, with the same messages and the same error fields. */
    submitAs,
    undo: () => {
      setValues(saved);
      setErrors({});
    },
  };
}
