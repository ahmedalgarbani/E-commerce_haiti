'use client';

import { X } from '@phosphor-icons/react/ssr';
import { useEffect, useRef, type ReactNode } from 'react';
import { cx } from '@/lib/cx';
import { IconButton } from './button';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  /** `side` slides in from the edge of a wide screen; both are bottom sheets on a phone. */
  place?: 'side' | 'center';
  className?: string;
  children: ReactNode;
}

/** A native modal dialog: focus stays inside, Escape and the back gesture close it. */
export function Sheet({ isOpen, onClose, title, place = 'center', className, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (isOpen && !element.open) {
      // The page stops scrolling behind a dialog. Where its scroll bar took up room, that room stays, or the page would jump.
      const page = document.documentElement;
      page.toggleAttribute('data-had-scroll-bar', window.innerWidth > page.clientWidth);
      element.showModal();
    }
    if (!isOpen && element.open) element.close();
  }, [isOpen]);

  return (
    // The backdrop belongs to the dialog element, so a click on the element itself is a click outside.
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={dialog}
      aria-label={title}
      onClose={onClose}
      onClick={(event) => event.target === event.currentTarget && onClose()}
      className={cx('sheet', place === 'side' ? 'sheet-side' : 'sheet-center', className)}
    >
      <div className="flex max-h-[inherit] min-h-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 py-3 ps-5 pe-3">
          <h2 className="text-2xl">{title}</h2>
          <IconButton aria-label="إغلاق" onClick={onClose}>
            <X size={22} weight="bold" />
          </IconButton>
        </header>
        {children}
      </div>
    </dialog>
  );
}
