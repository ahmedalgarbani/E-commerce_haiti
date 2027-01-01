'use client';

import { CheckCircle, WarningCircle } from '@phosphor-icons/react/ssr';
import { create } from 'zustand';

interface Action {
  label: string;
  run: () => void;
}

interface Toast {
  id: number;
  text: string;
  isProblem: boolean;
  action?: Action;
}

const SHOWN_FOR = 4200;
/** Long enough to notice a wrong tap and take it back. */
const SHOWN_WITH_ACTION = 8000;
let lastId = 0;

const useToasts = create<{ toasts: Toast[] }>(() => ({ toasts: [] }));

const hide = (id: number) => useToasts.setState(({ toasts }) => ({ toasts: toasts.filter((toast) => toast.id !== id) }));

function show(text: string, isProblem: boolean, action?: Action): void {
  lastId += 1;
  const id = lastId;
  useToasts.setState(({ toasts }) => ({ toasts: [...toasts.slice(-2), { id, text, isProblem, action }] }));
  setTimeout(() => hide(id), action ? SHOWN_WITH_ACTION : SHOWN_FOR);
}

export const toast = {
  done: (text: string, action?: Action) => show(text, false, action),
  problem: (text: string) => show(text, true),
};

export function Toaster() {
  const toasts = useToasts((state) => state.toasts);
  return (
    <div className="toaster pointer-events-none fixed inset-x-4 top-auto bottom-24 z-50 w-auto justify-items-center gap-2 bg-transparent open:grid md:bottom-8" role="status" popover="manual" ref={keepOnTop} data-count={toasts.length}>
      {toasts.map(({ id, text, isProblem, action }) => (
        <p key={id} className="rise flex items-center gap-2.5 rounded-2xl bg-ink px-5 py-3 font-medium text-wall shadow-float">
          {isProblem ? <WarningCircle size={22} weight="fill" className="shrink-0" /> : <CheckCircle size={22} weight="fill" className="shrink-0" />}
          {text}
          {action && (
            <button type="button" onClick={() => { action.run(); hide(id); }} className="link pointer-events-auto -my-2 min-h-10 shrink-0 ps-2 font-semibold">
              {action.label}
            </button>
          )}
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
