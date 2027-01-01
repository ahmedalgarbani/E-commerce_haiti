'use client';

import { CircleNotch } from '@phosphor-icons/react/ssr';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { cx } from '@/lib/cx';
import { askFirst } from './confirm';

interface Props {
  isDirty: boolean;
  isSaving: boolean;
  onUndo: () => void;
  /** «احفظ التغييرات» unless the form creates something. */
  label?: string;
}

/** The link this press would follow away from the page, if any. */
function wayOut(event: MouseEvent): string | null {
  const link = (event.target as Element).closest<HTMLAnchorElement>('a[href]');
  const opensElsewhere = !link || link.target === '_blank' || link.origin !== location.origin || event.ctrlKey || event.metaKey || event.shiftKey;
  return opensElsewhere || link.pathname === location.pathname ? null : link.href;
}

/** Holds people back while something is unsaved: by a question on our own links, by the browser's when the tab is closed. */
function useGuard(isDirty: boolean): void {
  const router = useRouter();
  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    const ask = (event: MouseEvent) => {
      const href = wayOut(event);
      if (!href) return;
      event.preventDefault();
      event.stopPropagation();
      void askFirst({ title: 'تخرج قبل الحفظ؟', text: 'ما غيّرته في هذه الشاشة سيضيع.', action: 'اخرج بلا حفظ' }).then((isSure) => isSure && router.push(href));
    };
    addEventListener('beforeunload', warn);
    document.addEventListener('click', ask, true);
    return () => {
      removeEventListener('beforeunload', warn);
      document.removeEventListener('click', ask, true);
    };
  }, [isDirty, router]);
}

/** Rises from the bottom while there is something unsaved. */
export function SaveBar({ isDirty, isSaving, onUndo, label = 'احفظ التغييرات' }: Props) {
  useGuard(isDirty);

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
