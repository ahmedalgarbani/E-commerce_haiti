'use client';

import { ChartBar, Table as TableIcon } from '@phosphor-icons/react/ssr';
import { useState, type ReactNode } from 'react';
import { IconButton } from '@/components/ui/button';
import { cx } from '@/lib/cx';

interface Props {
  /** What the chart shows, or better, what it found. */
  title: string;
  note?: ReactNode;
  table: { head: string[]; rows: (string | number)[][] };
  className?: string;
  /** Extra controls beside the title. */
  actions?: ReactNode;
  children: ReactNode;
}

/** A chart with its words, and the same numbers as a table for anyone who would rather read them. */
export function ChartCard({ title, note, table, className, actions, children }: Props) {
  const [isTable, setIsTable] = useState(false);
  const isEmpty = table.rows.length === 0;
  return (
    <section aria-label={title} className={cx('panel flex min-w-0 flex-col p-5 md:p-6', className)}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl">{title}</h2>
          {note && <p className="mt-0.5 text-sm text-ink-2">{note}</p>}
        </div>
        {!isEmpty && (
          <div className="-me-2 -mt-1.5 flex items-center gap-1">
            {actions}
            <IconButton aria-label={isTable ? 'اعرض الرسم' : 'اعرض الأرقام في جدول'} aria-pressed={isTable} onClick={() => setIsTable(!isTable)} className="text-ink-2">
              {isTable ? <ChartBar size={20} /> : <TableIcon size={20} />}
            </IconButton>
          </div>
        )}
      </div>
      {isEmpty ? <p className="grid flex-1 place-items-center py-10 text-center text-ink-2">لا توجد بيانات في هذه الفترة</p> : isTable ? <Numbers {...table} /> : children}
    </section>
  );
}

function Numbers({ head, rows }: Props['table']) {
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- lets the keyboard scroll a long table
    <div className="-mx-2 max-h-72 overflow-auto" tabIndex={0} role="region" aria-label="الأرقام">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-raised text-ink-2">
          <tr>{head.map((name) => <th key={name} scope="col" className="px-2 py-2 text-start font-medium whitespace-nowrap">{name}</th>)}</tr>
        </thead>
        <tbody className="tabular-nums">
          {rows.map((row, i) => (
            <tr key={i} className="border-t border-line">
              {row.map((cell, place) => <td key={place} className="px-2 py-2">{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
