'use client';

import { ArrowClockwise } from '@phosphor-icons/react/ssr';
import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { messageOf } from '@/lib/api/browser';

interface Props<T> {
  query: UseQueryResult<T>;
  /** Shown before the first answer. A list of rows when left out. */
  skeleton?: ReactNode;
  children: (data: T) => ReactNode;
}

/** Waiting, failure and the answer itself, told the same way on every screen. */
export function Loaded<T>({ query, skeleton, children }: Props<T>) {
  if (query.data !== undefined) return children(query.data);
  if (query.isError) {
    return (
      <div role="alert" className="grid justify-items-center gap-4 px-6 py-16 text-center">
        <p className="text-lg font-medium">{messageOf(query.error)}</p>
        <Button look="outline" size="sm" onClick={() => void query.refetch()}>
          <ArrowClockwise size={18} weight="bold" />
          حاول مرة أخرى
        </Button>
      </div>
    );
  }
  return skeleton ?? <RowsSkeleton />;
}

export function RowsSkeleton({ rows = 7 }: { rows?: number }) {
  return (
    <div aria-busy="true" className="grid gap-5 p-5">
      <span className="sr-only">نحمّل البيانات</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4">
          <span className="skeleton h-9 w-12" />
          <span className="skeleton h-4 flex-1" style={{ maxWidth: `${62 - ((i * 13) % 34)}%` }} />
          <span className="skeleton ms-auto h-4 w-16" />
        </div>
      ))}
    </div>
  );
}

/** What a list says when it has nothing, and what to do about it. */
export function Nothing({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="grid justify-items-center gap-3 px-6 py-16 text-center">
      <p className="font-display text-2xl font-semibold">{title}</p>
      {children && <div className="grid max-w-md justify-items-center gap-5 text-ink-2">{children}</div>}
    </div>
  );
}
