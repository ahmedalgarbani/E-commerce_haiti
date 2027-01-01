'use client';

import { CheckCircle, WarningCircle } from '@phosphor-icons/react/ssr';
import { create } from 'zustand';

interface Toast {
  id: number;
  text: string;
  isProblem: boolean;
}

const SHOWN_FOR = 4200;
let lastId = 0;

const useToasts = create<{ toasts: Toast[] }>(() => ({ toasts: [] }));

function show(text: string, isProblem: boolean): void {
  lastId += 1;
  const id = lastId;
  useToasts.setState(({ toasts }) => ({ toasts: [...toasts.slice(-2), { id, text, isProblem }] }));
  setTimeout(() => useToasts.setState(({ toasts }) => ({ toasts: toasts.filter((toast) => toast.id !== id) })), SHOWN_FOR);
}

export const toast = {
  done: (text: string) => show(text, false),
  problem: (text: string) => show(text, true),
};

export function Toaster() {
  const toasts = useToasts((state) => state.toasts);
  return (
    <div className="pointer-events-none fixed inset-x-4 top-auto bottom-24 z-50 w-auto justify-items-center gap-2 bg-transparent open:grid md:bottom-8" role="status" popover="manual" ref={keepOnTop} data-count={toasts.length}>
      {toasts.map(({ id, text, isProblem }) => (
        <p key={id} className="rise flex items-center gap-2.5 rounded-2xl bg-ink px-5 py-3 font-medium text-wall shadow-float">
          {isProblem ? <WarningCircle size={22} weight="fill" className="shrink-0" /> : <CheckCircle size={22} weight="fill" className="shrink-0" />}
          {text}
        </p>
      ))}
    </div>
  );
}

/** A popover joins the browser's top layer, so messages stay visible above an open dialog. */
function keepOnTop(element: HTMLDivElement | null) {
  if (!element) return;
  const observer = new MutationObserver(() => {
    if (element.matches(':popover-open')) element.hidePopover();
    if (element.childElementCount > 0) element.showPopover();
  });
  observer.observe(element, { childList: true });
  return () => observer.disconnect();
}
