'use client';

import { ArrowRight } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { useEffect, type ReactNode } from 'react';
import { useSession } from '../session';
import { usePulse } from '../shell/use-pulse';

interface Props {
  title: string;
  /** One line under the title, only when the screen needs explaining. */
  note?: ReactNode;
  back?: { href: string; label: string };
  /** Main actions of the screen. */
  children?: ReactNode;
}

export function PageTitle({ title, note, back, children }: Props) {
  useTabTitle(title);
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 md:mb-8">
      <div className="min-w-0">
        {back && (
          <Link href={back.href} className="-ms-1 mb-1 inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-ink-2 hover:text-ink">
            <ArrowRight size={17} weight="bold" />
            {back.label}
          </Link>
        )}
        <h1 className="text-3xl md:text-4xl">{title}</h1>
        {note && <div className="mt-1.5 max-w-2xl text-ink-2">{note}</div>}
      </div>
      {children && <div className="flex max-w-full flex-wrap items-center gap-2.5">{children}</div>}
    </header>
  );
}

/** Names the browser tab after the screen, with the number of waiting orders in front, so it shows from another tab. */
function useTabTitle(title: string): void {
  const { general } = useSession();
  const waiting = usePulse().data?.pending ?? 0;
  useEffect(() => {
    const wanted = `${waiting > 0 ? `(${waiting}) ` : ''}${title} | ${general.name}`;
    const apply = () => {
      if (document.title !== wanted) document.title = wanted;
    };
    apply();
    // The router writes the section's own title a moment after each page change.
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [title, waiting, general.name]);
}
