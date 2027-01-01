'use client';

import { CaretLeft, CaretRight } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { Fragment, type ReactNode } from 'react';
import { IconButton } from '@/components/ui/button';
import { cx } from '@/lib/cx';
import { number } from '@/lib/format';
import type { Page } from '../types';

export interface Column<Row> {
  head: string;
  cell: (row: Row) => ReactNode;
  /** Where the cell goes when a row becomes a card on a phone. */
  onPhone?: 'main' | 'side' | 'line' | 'hidden';
  isNumber?: boolean;
  /** Holds something to press, so it must stay above the row's own link. */
  isActive?: boolean;
  className?: string;
}

interface Props<Row> {
  label: string;
  columns: Column<Row>[];
  rows: Row[];
  keyOf: (row: Row) => string;
  /** Makes the whole row open a page. */
  hrefOf?: (row: Row) => string;
  /** Puts a heading above every run of rows that share it, such as the day of a movement. */
  groupOf?: (row: Row) => string;
  /** A newer answer is on its way. */
  isStale?: boolean;
}

/** A table on a wide screen, and the same rows as a list of cards on a phone. */
export function Table<Row>({ label, columns, rows, keyOf, hrefOf, groupOf, isStale }: Props<Row>) {
  return (
    <table className={cx('records transition-opacity', isStale && 'opacity-55')}>
      <caption className="sr-only">{label}</caption>
      <thead>
        <tr>
          {columns.map(({ head, className }) => (
            <th key={head} scope="col" className={className}>{head}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, place) => {
          const group = groupOf?.(row);
          const startsGroup = group !== undefined && (place === 0 || group !== groupOf?.(rows[place - 1]!));
          return (
            <Fragment key={keyOf(row)}>
              {startsGroup && (
                <tr className="is-group">
                  <th scope="rowgroup" colSpan={columns.length}>{group}</th>
                </tr>
              )}
              <tr>
                {columns.map(({ head, cell, onPhone = 'line', isNumber, isActive, className }, i) => (
                  <td
                    key={head}
                    data-label={head}
                    className={cx(onPhone !== 'main' && `on-phone-${onPhone}`, isNumber && 'is-number', isActive && 'is-active-cell', className)}
                  >
                    {i === 0 && hrefOf ? (
                      <Link href={hrefOf(row)} className="after:absolute after:inset-0 after:content-['']">{cell(row)}</Link>
                    ) : (
                      cell(row)
                    )}
                  </td>
                ))}
              </tr>
            </Fragment>
          );
        })}
      </tbody>
    </table>
  );
}

/** Where we are in a long list, and the way on. Nothing to show when it fits on one page. */
export function Pager({ page: { total, page, pageSize }, onGo }: { page: Page<unknown>; onGo: (page: number) => void }) {
  const last = Math.max(1, Math.ceil(total / pageSize));
  if (last === 1) return null;
  return (
    <nav aria-label="صفحات القائمة" className="flex items-center justify-between gap-4 border-t border-line px-5 py-2.5 text-sm text-ink-2">
      <p className="tabular-nums">
        من {number((page - 1) * pageSize + 1)} إلى {number(Math.min(total, page * pageSize))}، والمجموع {number(total)}
      </p>
      <div className="flex gap-1">
        <IconButton aria-label="الصفحة السابقة" disabled={page <= 1} onClick={() => onGo(page - 1)} className="disabled:opacity-35">
          <CaretRight size={18} weight="bold" />
        </IconButton>
        <IconButton aria-label="الصفحة التالية" disabled={page >= last} onClick={() => onGo(page + 1)} className="disabled:opacity-35">
          <CaretLeft size={18} weight="bold" />
        </IconButton>
      </div>
    </nav>
  );
}
