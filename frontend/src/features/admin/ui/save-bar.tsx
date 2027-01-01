'use client';

import { CircleNotch } from '@phosphor-icons/react/ssr';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { cx } from '@/lib/cx';

interface Props {
  isDirty: boolean;
  isSaving: boolean;
  onUndo: () => void;
  /** «احفظ التغييرات» unless the form creates something. */
  label?: string;
}

/** Rises from the bottom while there is something unsaved, and warns before the tab is closed on it. */
export function SaveBar({ isDirty, isSaving, onUndo, label = 'احفظ التغييرات' }: Props) {
  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, [isDirty]);

  return (
    <div
      inert={!isDirty}
      className={cx(
        'save-bar sticky bottom-20 z-20 mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-2xl bg-ink px-4 py-3 ps-5 text-wall shadow-float transition duration-300 ease-soft lg:bottom-5',
        !isDirty && 'translate-y-6 opacity-0',
      )}
    >
      <p className="font-medium">عندك تغييرات لم تُحفظ</p>
      <div className="flex gap-2 max-sm:flex-1">
        <button type="button" onClick={onUndo} disabled={isSaving} className="min-h-10 rounded-xl px-4 text-sm font-semibold transition hover:bg-wall/15">تراجع</button>
        <Button type="submit" size="sm" disabled={isSaving} className="max-sm:flex-1">
          {isSaving && <CircleNotch size={18} className="animate-spin" />}
          {label}
        </Button>
      </div>
    </div>
  );
}
