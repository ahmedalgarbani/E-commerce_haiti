'use client';

import { useId, useRef, type ReactNode } from 'react';
import { cx } from '@/lib/cx';

interface Props {
  label: string;
  /** What the button shows. */
  trigger: ReactNode;
  triggerClassName?: string;
  children: ReactNode;
}

/** A small list of actions beside its button. The browser closes it on Escape or a click elsewhere. */
export function PopupMenu({ label, trigger, triggerClassName, children }: Props) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  const place = () => {
    const box = button.current!.getBoundingClientRect();
    const style = menu.current!.style;
    const isNearLeft = box.left < innerWidth / 2;
    const isNearBottom = box.bottom > innerHeight - 260;
    style.left = isNearLeft ? `${Math.max(8, box.left)}px` : 'auto';
    style.right = isNearLeft ? 'auto' : `${Math.max(8, innerWidth - box.right)}px`;
    style.top = isNearBottom ? 'auto' : `${box.bottom + 6}px`;
    style.bottom = isNearBottom ? `${innerHeight - box.top + 6}px` : 'auto';
  };

  return (
    <>
      <button ref={button} type="button" popoverTarget={id} aria-label={label} className={cx('grid size-11 shrink-0 place-items-center rounded-full transition hover:bg-sunken', triggerClassName)}>
        {trigger}
      </button>
      {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- keyboard users press the buttons inside */}
      <div ref={menu} id={id} popover="auto" className="popup" onBeforeToggle={(event) => event.newState === 'open' && place()} onClick={() => menu.current?.hidePopover()}>
        {children}
      </div>
    </>
  );
}
